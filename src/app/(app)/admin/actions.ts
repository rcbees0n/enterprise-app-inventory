"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/session";
import { readSpreadsheet } from "@/lib/import/workbook";
import { importRows, type ImportSummary } from "@/lib/import/importer";
import { clearSampleData, loadSampleData } from "@/lib/sample-data";

const MAX_BYTES = 10 * 1024 * 1024;

async function admin() {
  const user = await getCurrentUser();
  if (!user?.perms.canAdmin) throw new Error("Administrator role required.");
  return user;
}

export interface PreviewRow {
  rowNumber: number;
  name: string;
  vendor: string;
  action: "create" | "update" | "skip";
  warnings: string[];
  errors: string[];
  hasContract: boolean;
  contacts: number;
}
export interface PreviewResult {
  ok: boolean;
  message?: string;
  mapping?: { header: string; key: string | null }[];
  rows?: PreviewRow[];
  summary?: ImportSummary;
}

async function parseUpload(formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) throw new Error("Choose a spreadsheet to upload.");
  if (file.size > MAX_BYTES) throw new Error("File is larger than 10 MB.");
  return { file, parsed: await readSpreadsheet(file.name, await file.arrayBuffer()) };
}

export async function previewImport(_prev: PreviewResult, formData: FormData): Promise<PreviewResult> {
  try {
    await admin();
    const { parsed } = await parseUpload(formData);
    const rows: PreviewRow[] = [];
    for (const r of parsed.rows) {
      const name = String(r.values.name ?? "");
      const vendor = r.values.vendor ? String(r.values.vendor) : "";
      const existing = name
        ? await prisma.application.findFirst({
            where: { name: { equals: name, mode: "insensitive" }, vendor: vendor ? { equals: vendor, mode: "insensitive" } : null },
            select: { id: true },
          })
        : null;
      rows.push({
        rowNumber: r.rowNumber, name, vendor,
        action: r.errors.length ? "skip" : existing ? "update" : "create",
        warnings: r.warnings, errors: r.errors,
        hasContract: Boolean(r.values.contractNumber || r.values.annualCost || r.values.endDate || r.values.renewalDate || r.values.licenseQuantity),
        contacts: [r.values.businessOwner, r.values.technicalPoc, r.values.supportPoc].filter(Boolean).length,
      });
    }
    if (!rows.length) return { ok: false, message: "No data rows found. Make sure the first sheet has a header row with an application or software name column." };
    return { ok: true, mapping: parsed.mappedHeaders, rows };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function commitImport(_prev: PreviewResult, formData: FormData): Promise<PreviewResult> {
  try {
    const user = await admin();
    const { file, parsed } = await parseUpload(formData);
    const summary = await importRows(parsed.rows);
    await audit(user, {
      action: "import", entityType: "Import",
      summary: `Imported ${file.name}: ${summary.created} created, ${summary.updated} updated, ${summary.skipped} skipped`,
      changes: { ...summary },
    });
    revalidatePath("/", "layout");
    return { ok: true, summary };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export interface DataResult { ok: boolean; message: string }

export async function loadSamplesAction(): Promise<DataResult> {
  const user = await admin();
  const n = await loadSampleData(prisma);
  await audit(user, { action: "create", entityType: "Sample data", summary: `Loaded ${n} sample applications` });
  revalidatePath("/", "layout");
  return { ok: true, message: n ? `Loaded ${n} sample applications.` : "Sample applications are already loaded." };
}

export async function clearSamplesAction(): Promise<DataResult> {
  const user = await admin();
  const n = await clearSampleData(prisma);
  await audit(user, { action: "delete", entityType: "Sample data", summary: `Removed ${n} sample applications` });
  revalidatePath("/", "layout");
  return { ok: true, message: `Removed ${n} sample applications.` };
}

export async function clearAllAction(confirmation: string): Promise<DataResult> {
  const user = await admin();
  if (confirmation !== "DELETE ALL") return { ok: false, message: 'Type "DELETE ALL" to confirm.' };
  const { count } = await prisma.application.deleteMany({});
  await audit(user, { action: "delete", entityType: "All data", summary: `Removed all ${count} applications` });
  revalidatePath("/", "layout");
  return { ok: true, message: `Removed all ${count} applications.` };
}
