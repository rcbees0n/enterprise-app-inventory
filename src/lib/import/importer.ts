import type { ContactRole, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { ParsedRow } from "./parse";

export interface ImportSummary {
  created: number;
  updated: number;
  skipped: number;
  contracts: number;
  contacts: number;
}

type V = ParsedRow["values"];
const str = (v: unknown) => (v === null || v === undefined ? undefined : String(v));
const def = <T,>(v: T | null | undefined) => (v === null ? undefined : v);

async function findApp(tx: Prisma.TransactionClient, name: string, vendor: string | undefined) {
  return tx.application.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      vendor: vendor ? { equals: vendor, mode: "insensitive" } : null,
    },
    include: { contracts: true, contacts: true },
  });
}

function appData(v: V, extras: Record<string, string>) {
  const extraNotes = Object.entries(extras).map(([k, val]) => `${k}: ${val}`).join("\n");
  const notes = [str(v.notes), extraNotes].filter(Boolean).join("\n");
  return {
    version: def(str(v.version)),
    category: def(str(v.category)),
    appType: def(v.appType as never),
    lifecycleStatus: def(v.lifecycleStatus as never),
    criticality: def(v.criticality as never),
    hostingModel: def(v.hostingModel as never),
    department: def(str(v.department)),
    location: def(str(v.location)),
    userCount: def(v.userCount as number | null),
    url: def(str(v.url)),
    description: def(str(v.description)),
    notes: notes || undefined,
  };
}

function contractData(v: V) {
  const d = {
    vendor: def(str(v.vendor)),
    reseller: def(str(v.reseller)),
    contractNumber: def(str(v.contractNumber)),
    poNumber: def(str(v.poNumber)),
    status: def(v.contractStatus as never),
    licenseType: def(v.licenseType as never),
    licenseMetric: def(v.licenseMetric as never),
    licenseQuantity: def(v.licenseQuantity as number | null),
    licensesInUse: def(v.licensesInUse as number | null),
    termMonths: def(v.termMonths as number | null),
    notificationDate: def(v.notificationDate as Date | null),
    renewalPlan: def(v.renewalPlan as never),
    notifyContacts: def(str(v.notifyContacts)),
    quantity: def(v.quantity as number | null),
    unitCost: def(str(v.unitCost)),
    paymentMethod: def(str(v.paymentMethod)),
    notes: def(str(v.contractNotes)),
    startDate: def(v.startDate as Date | null),
    endDate: def(v.endDate as Date | null),
    renewalDate: def(v.renewalDate as Date | null),
    autoRenew: def(v.autoRenew as boolean | null),
    noticePeriodDays: def(v.noticePeriodDays as number | null),
    annualCost: def(str(v.annualCost)),
    totalContractValue: def(str(v.totalContractValue)),
    currency: def(str(v.currency)?.toUpperCase().slice(0, 3)),
    costCenter: def(str(v.costCenter)),
    glAccount: def(str(v.glAccount)),
    paymentTerms: def(str(v.paymentTerms)),
    supportLevel: def(str(v.supportLevel)),
    maintenanceEndDate: def(v.maintenanceEndDate as Date | null),
    warrantyEndDate: def(v.warrantyEndDate as Date | null),
    documentUrl: def(str(v.documentUrl)),
  };
  const hasAny = Object.entries(d).some(([k, val]) => k !== "vendor" && val !== undefined);
  return hasAny ? d : null;
}

function contactsFrom(v: V): { role: ContactRole; name: string; email?: string; phone?: string }[] {
  const list: { role: ContactRole; name?: string; email?: string; phone?: string }[] = [
    { role: "BUSINESS_OWNER", name: str(v.businessOwner), email: str(v.businessOwnerEmail), phone: str(v.businessOwnerPhone) },
    { role: "TECHNICAL_POC", name: str(v.technicalPoc), email: str(v.technicalPocEmail) },
    { role: "SUPPORT_POC", name: str(v.supportPoc), email: str(v.supportPocEmail), phone: str(v.supportPhone) },
  ];
  return list
    .map((c) => ({ ...c, name: c.name ?? c.email }))
    .filter((c): c is { role: ContactRole; name: string; email?: string; phone?: string } => Boolean(c.name));
}

/** Upsert parsed rows. Re-importing the same sheet updates rather than duplicates. */
export async function importRows(rows: ParsedRow[], opts: { markSample?: boolean } = {}): Promise<ImportSummary> {
  const summary: ImportSummary = { created: 0, updated: 0, skipped: 0, contracts: 0, contacts: 0 };
  for (const row of rows) {
    if (row.errors.length) { summary.skipped++; continue; }
    const v = row.values;
    const name = String(v.name);
    const vendor = str(v.vendor);
    await prisma.$transaction(async (tx) => {
      const existing = await findApp(tx, name, vendor);
      const data = appData(v, row.extras);
      let appId: string;
      if (existing) {
        // Append rather than overwrite notes, and never clobber a value with a blank.
        const notes = data.notes && existing.notes && !existing.notes.includes(data.notes) ? `${existing.notes}\n${data.notes}` : data.notes ?? undefined;
        await tx.application.update({ where: { id: existing.id }, data: { ...data, notes } });
        appId = existing.id;
        summary.updated++;
      } else {
        const created = await tx.application.create({ data: { name, vendor: vendor ?? null, ...data, isSample: Boolean(opts.markSample) } });
        appId = created.id;
        summary.created++;
      }

      const c = contractData(v);
      if (c) {
        const contracts = existing?.contracts ?? [];
        const match =
          (c.contractNumber && contracts.find((k) => k.contractNumber?.toLowerCase() === c.contractNumber!.toLowerCase())) ||
          (!c.contractNumber && contracts.length === 1 ? contracts[0] : undefined);
        if (match) await tx.contract.update({ where: { id: match.id }, data: c });
        else await tx.contract.create({ data: { ...c, vendor: c.vendor ?? vendor, applicationId: appId } });
        summary.contracts++;
      }

      for (const person of contactsFrom(v)) {
        const same = existing?.contacts.find((k) => k.role === person.role && k.name.toLowerCase() === person.name.toLowerCase());
        if (same) {
          await tx.contact.update({ where: { id: same.id }, data: { email: person.email ?? undefined, phone: person.phone ?? undefined } });
        } else {
          await tx.contact.create({
            data: { applicationId: appId, role: person.role, name: person.name, email: person.email, phone: person.phone },
          });
        }
        summary.contacts++;
      }
    });
  }
  return summary;
}
