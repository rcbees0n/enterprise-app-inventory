/**
 * Command-line import:  npm run import -- path/to/tracker.xlsx [--dry-run]
 */
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { PrismaClient } from "@prisma/client";
import { readSpreadsheet } from "../src/lib/import/workbook";
import { importRows } from "../src/lib/import/importer";

async function main() {
  const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const dryRun = process.argv.includes("--dry-run");
  if (!file) throw new Error("Usage: npm run import -- <file.xlsx|file.csv> [--dry-run]");
  const buf = await readFile(file);
  const parsed = await readSpreadsheet(basename(file), buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);

  console.log("Column mapping:");
  for (const m of parsed.mappedHeaders) console.log(`  ${m.header.padEnd(32)} → ${m.key ?? "(kept in notes)"}`);
  for (const r of parsed.rows) for (const msg of [...r.errors, ...r.warnings]) console.log(`  row ${r.rowNumber}: ${msg}`);
  console.log(`${parsed.rows.length} rows found, ${parsed.rows.filter((r) => r.errors.length).length} with errors.`);
  if (dryRun) return;

  const summary = await importRows(parsed.rows);
  console.log(`Created ${summary.created}, updated ${summary.updated}, skipped ${summary.skipped}.`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => new PrismaClient().$disconnect());
