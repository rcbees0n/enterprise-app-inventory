import ExcelJS from "exceljs";
import { ENUM_ALIASES, TEMPLATE_COLUMNS } from "./columns";
import { gridToRows, parseCsv, parseRows, type Cell } from "./parse";
import { humanize } from "@/lib/format";

function cellValue(v: ExcelJS.CellValue): Cell {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v;
  if (typeof v === "object") {
    if ("result" in v) return cellValue(v.result as ExcelJS.CellValue);
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v) return String(v.text);
    if ("error" in v) return null;
    return null;
  }
  return v as Cell;
}

export async function readSpreadsheet(fileName: string, data: ArrayBuffer) {
  let grid: Cell[][];
  if (/\.csv$/i.test(fileName)) {
    grid = parseCsv(new TextDecoder().decode(data));
  } else if (/\.xlsx$/i.test(fileName)) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(data);
    // Use the sheet with the most rows (trackers often have a cover/notes tab).
    const sheet = [...wb.worksheets].filter((s) => s.state === "visible").sort((a, b) => b.actualRowCount - a.actualRowCount)[0];
    if (!sheet) throw new Error("The workbook has no visible worksheets.");
    grid = [];
    sheet.eachRow({ includeEmpty: true }, (row, n) => {
      const vals = (row.values as ExcelJS.CellValue[]).slice(1).map(cellValue);
      grid[n - 1] = vals;
    });
    grid = Array.from(grid, (r) => r ?? []);
  } else {
    throw new Error("Upload an .xlsx or .csv file. (Save older .xls files as .xlsx first.)");
  }
  const { headers, rows, firstDataRow } = gridToRows(grid);
  return parseRows(headers, rows, firstDataRow);
}

const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF312E81" } };

function styleHeader(ws: ExcelJS.Worksheet) {
  const r = ws.getRow(1);
  r.font = { bold: true, color: { argb: "FFFFFFFF" } };
  r.fill = HEADER_FILL;
  r.height = 22;
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

/** Blank import template with an example row and an instructions sheet. */
export async function buildTemplate(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Applications");
  ws.columns = TEMPLATE_COLUMNS().map((c) => ({ header: c.header, key: c.key, width: Math.max(14, c.header.length + 4) }));
  ws.addRow(Object.fromEntries(TEMPLATE_COLUMNS().map((c) => [c.key, c.example ?? ""])));
  styleHeader(ws);

  const help = wb.addWorksheet("Instructions");
  help.columns = [{ header: "Column", width: 26 }, { header: "Accepted values / format", width: 90 }];
  styleHeader(help);
  help.addRow(["Application Name", "Required. Rows are matched to existing applications by name + vendor, so re-importing updates instead of duplicating."]);
  for (const c of TEMPLATE_COLUMNS()) {
    if (c.kind === "enum") {
      const values = Object.keys(ENUM_ALIASES[c.enumName!]).map(humanize).join(", ");
      help.addRow([c.header, values]);
    } else if (c.kind === "date") help.addRow([c.header, "Date (Excel date, YYYY-MM-DD or MM/DD/YYYY)"]);
    else if (c.kind === "money") help.addRow([c.header, "Amount, e.g. 12500 or $12,500.00"]);
    else if (c.kind === "bool") help.addRow([c.header, "Yes / No"]);
  }
  help.addRow(["Other columns", "Columns that aren't recognized are kept and added to the application's notes."]);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export async function buildExport(rows: Record<string, unknown>[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Applications");
  ws.columns = TEMPLATE_COLUMNS().map((c) => ({
    header: c.header, key: c.key, width: Math.max(14, c.header.length + 4),
    style: c.kind === "date" ? { numFmt: "yyyy-mm-dd" } : c.kind === "money" ? { numFmt: "#,##0.00" } : undefined,
  }));
  for (const r of rows) ws.addRow(r);
  styleHeader(ws);
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: TEMPLATE_COLUMNS().length } };
  return Buffer.from(await wb.xlsx.writeBuffer());
}
