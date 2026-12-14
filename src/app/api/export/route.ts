import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { buildExport } from "@/lib/import/workbook";
import { humanize } from "@/lib/format";

/** Export the inventory in the same layout as the import template (no security data). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user?.perms.canView) return new Response("Unauthorized", { status: 401 });

  const apps = await prisma.application.findMany({ orderBy: { name: "asc" }, include: { contacts: true, contracts: true } });
  const rows: Record<string, unknown>[] = [];
  for (const a of apps) {
    const person = (role: string) => a.contacts.find((c) => c.role === role);
    const bo = person("BUSINESS_OWNER"), tp = person("TECHNICAL_POC"), sp = person("SUPPORT_POC");
    const base = {
      name: a.name, vendor: a.vendor, version: a.version, category: a.category,
      appType: humanize(a.appType), lifecycleStatus: humanize(a.lifecycleStatus), criticality: humanize(a.criticality),
      hostingModel: humanize(a.hostingModel), department: a.department, location: a.location, userCount: a.userCount, url: a.url, description: a.description,
      businessOwner: bo?.name, businessOwnerEmail: bo?.email, businessOwnerPhone: bo?.phone,
      technicalPoc: tp?.name, technicalPocEmail: tp?.email, supportPoc: sp?.name, supportPocEmail: sp?.email, supportPhone: sp?.phone,
      notes: a.notes,
    };
    const contracts = a.contracts.length ? a.contracts : [null];
    for (const c of contracts) {
      rows.push({
        ...base,
        ...(c && {
          contractNumber: c.contractNumber, poNumber: c.poNumber, reseller: c.reseller, contractStatus: humanize(c.status),
          licenseType: humanize(c.licenseType), licenseMetric: humanize(c.licenseMetric), licenseQuantity: c.licenseQuantity, licensesInUse: c.licensesInUse, termMonths: c.termMonths,
          notificationDate: c.notificationDate, renewalPlan: humanize(c.renewalPlan), notifyContacts: c.notifyContacts,
          quantity: c.quantity, unitCost: c.unitCost ? Number(c.unitCost) : null, paymentMethod: c.paymentMethod, contractNotes: c.notes,
          startDate: c.startDate, endDate: c.endDate, renewalDate: c.renewalDate, autoRenew: c.autoRenew ? "Yes" : "No",
          noticePeriodDays: c.noticePeriodDays, annualCost: c.annualCost ? Number(c.annualCost) : null,
          totalContractValue: c.totalContractValue ? Number(c.totalContractValue) : null, currency: c.currency,
          costCenter: c.costCenter, glAccount: c.glAccount, paymentTerms: c.paymentTerms, supportLevel: c.supportLevel,
          maintenanceEndDate: c.maintenanceEndDate, warrantyEndDate: c.warrantyEndDate, documentUrl: c.documentUrl,
        }),
      });
    }
  }
  const buf = await buildExport(rows);
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="application-inventory-${stamp}.xlsx"`,
    },
  });
}
