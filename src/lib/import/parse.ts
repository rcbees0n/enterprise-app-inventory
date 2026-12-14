import { COLUMNS, matchEnum, matchHeader, type ColumnDef } from "./columns";

export type Cell = string | number | boolean | Date | null;
export type RawRow = Record<string, Cell>;

export interface ParsedRow {
  rowNumber: number;
  values: Record<string, string | number | boolean | Date | null>;
  extras: Record<string, string>;
  warnings: string[];
  errors: string[];
}

export interface ParseOutput {
  mappedHeaders: { header: string; key: string | null }[];
  rows: ParsedRow[];
}

const COL_BY_KEY = new Map(COLUMNS.map((c) => [c.key, c]));

/** Convert Excel serials, US-style and ISO strings to a UTC date. */
export function parseDate(v: Cell): Date | null | "invalid" {
  if (v === null || v === "") return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? "invalid" : new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  if (typeof v === "number") {
    if (v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86_400_000);
    return "invalid";
  }
  const s = String(v).trim();
  if (!s || /^(n\/?a|none|tbd|-+)$/i.test(s)) return null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const d = new Date(Date.UTC(y, +m[1] - 1, +m[2]));
    return Number.isNaN(d.getTime()) || +m[1] > 12 ? "invalid" : d;
  }
  const t = Date.parse(s);
  if (!Number.isNaN(t)) {
    const d = new Date(t);
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  }
  return "invalid";
}

export function parseMoney(v: Cell): string | null | "invalid" {
  if (v === null || v === "") return null;
  if (typeof v === "number") return v.toFixed(2);
  const s = String(v).trim();
  if (!s || /^(n\/?a|none|tbd|-+)$/i.test(s)) return null;
  if (/^(free|\$?0)$/i.test(s)) return "0.00";
  const neg = /^\(.*\)$/.test(s);
  const cleaned = s.replace(/[()$€£,\s]|usd|eur|gbp/gi, "");
  const mult = /k$/i.test(cleaned) ? 1000 : /m$/i.test(cleaned) ? 1_000_000 : 1;
  const n = Number(cleaned.replace(/[km]$/i, "")) * mult;
  if (Number.isNaN(n)) return "invalid";
  return (neg ? -n : n).toFixed(2);
}

export function parseIntCell(v: Cell): number | null | "invalid" {
  if (v === null || v === "") return null;
  if (typeof v === "number") return Math.round(v);
  const s = String(v).trim().replace(/,/g, "");
  if (!s || /^(n\/?a|none|tbd|-+)$/i.test(s)) return null;
  if (/^(unlimited|enterprise|site)$/i.test(s)) return null;
  const n = Number(s.replace(/[^\d.]/g, ""));
  return s.match(/\d/) && !Number.isNaN(n) ? Math.round(n) : "invalid";
}

export function parseBool(v: Cell): boolean | null {
  if (v === null || v === "") return null;
  if (typeof v === "boolean") return v;
  return /^(y|yes|true|1|x|auto|on)$/i.test(String(v).trim());
}

function convert(col: ColumnDef, v: Cell, warnings: string[]) {
  const label = col.header;
  switch (col.kind) {
    case "date": {
      const d = parseDate(v);
      if (d === "invalid") { warnings.push(`${label}: "${v}" is not a date I recognize, left blank`); return null; }
      return d;
    }
    case "money": {
      const m = parseMoney(v);
      if (m === "invalid") { warnings.push(`${label}: "${v}" is not an amount, left blank`); return null; }
      return m;
    }
    case "int": {
      const n = parseIntCell(v);
      if (n === "invalid") { warnings.push(`${label}: "${v}" is not a number, left blank`); return null; }
      return n;
    }
    case "bool":
      return parseBool(v);
    case "ignore":
      return null;
    case "people":
      return parsePeople(v);
    case "enum": {
      if (v === null || String(v).trim() === "") return null;
      if (/^(other|none|n\/?a|tbd|-+)$/i.test(String(v).trim())) return null;
      const e = matchEnum(col.enumName!, String(v));
      if (!e) warnings.push(`${label}: "${v}" not recognized, default used`);
      return e;
    }
    default: {
      if (v === null) return null;
      const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim();
      return s === "" ? null : s;
    }
  }
}

/**
 * People columns: plain text, or SharePoint person fields exported as
 * "Jane Doe;#10;#John Roe;#208" (name;#id pairs).
 */
export function parsePeople(v: Cell): string | null {
  if (v === null) return null;
  const s = String(v).trim();
  if (!s) return null;
  const names = s
    .split(/;#|;|\n/)
    .map((p) => p.trim())
    .filter((p) => p && !/^\d+$/.test(p));
  return names.length ? [...new Set(names)].join(", ") : null;
}

type Values = ParsedRow["values"];
const has = (v: unknown) => v !== null && v !== undefined && v !== "";

/**
 * Derive fields that trackers express indirectly: PO vs contract numbers,
 * term length, annual cost from a multi-year total, renewal plan effects, etc.
 * Only fills values that the sheet did not provide directly.
 */
export function deriveValues(values: Values, warnings: string[]) {
  const v = values;
  const notes = (key: string, text: unknown) => {
    if (!has(text)) return;
    v[key] = has(v[key]) ? `${v[key]}\n${text}` : String(text);
  };

  // "Agreement/PO #": PO numbers vs agreement/contract references vs placeholders.
  if (has(v.agreementRef)) {
    const ref = String(v.agreementRef).trim();
    if (/^p\.?o\.?\s*#?\s*\d/i.test(ref)) { if (!has(v.poNumber)) v.poNumber = ref.replace(/^p\.?o\.?\s*#?\s*/i, "PO "); }
    else if (/^(future|placeholder|ongoing|tbd|n\/?a)\b/i.test(ref)) {
      notes("contractNotes", `Agreement reference: ${ref}`);
      if (/^future/i.test(ref) && !has(v.lifecycleStatus)) v.lifecycleStatus = "PLANNED";
    } else if (!has(v.contractNumber)) v.contractNumber = ref;
  }
  delete v.agreementRef;

  // Only keep reference "links" that are actual URLs (SharePoint exports often drop the URL).
  if (has(v.referenceLinks) && !has(v.documentUrl)) {
    const url = String(v.referenceLinks).match(/https?:\/\/\S+/)?.[0];
    if (url) v.documentUrl = url;
  }
  delete v.referenceLinks;

  // Term length: "1-yr", "3 years", "18 months".
  if (!has(v.termMonths) && has(v.termLabel)) {
    const t = String(v.termLabel);
    const y = t.match(/(\d+)\s*-?\s*(yr|year)/i);
    const m = t.match(/(\d+)\s*-?\s*(mo|month)/i);
    if (y) v.termMonths = Number(y[1]) * 12;
    else if (m) v.termMonths = Number(m[1]);
    else if (/perpetual/i.test(t) && !has(v.renewalPlan)) v.renewalPlan = "NOT_APPLICABLE";
  }
  delete v.termLabel;

  if (v.startDate instanceof Date && v.endDate instanceof Date && v.endDate < v.startDate) {
    warnings.push("Contract End is before Contract Start: check the dates");
  }

  // Renewal plan implications.
  if (v.renewalPlan === "AUTO_RENEW" && !has(v.autoRenew)) v.autoRenew = true;
  if (v.renewalPlan === "TERMINATE" && !has(v.lifecycleStatus)) v.lifecycleStatus = "SUNSETTING";

  // Annual cost from the total term cost (one-time purchases have no annual cost).
  if (!has(v.annualCost) && has(v.totalContractValue) && v.licenseType !== "ONE_TIME" && v.licenseType !== "PERPETUAL") {
    const total = Number(v.totalContractValue);
    const months = Number(v.termMonths) || 12;
    if (total > 0) v.annualCost = (months >= 12 ? (total * 12) / months : total).toFixed(2);
  }
  if (has(v.totalContractValue) && Number(v.totalContractValue) === 0) v.totalContractValue = null;

  // For software, a billed quantity that isn't just the number of months is a license count.
  if (
    !has(v.licenseQuantity) && has(v.quantity) && v.licenseType !== "MONTH_TO_MONTH" &&
    /software|\bsw\b|licen[cs]e/i.test(String(v.category ?? "")) && Number(v.quantity) !== Number(v.termMonths)
  ) v.licenseQuantity = v.quantity;

  // Location notes fold into the location.
  if (has(v.locationNotes)) v.location = has(v.location) ? `${v.location}: ${v.locationNotes}` : v.locationNotes;
  delete v.locationNotes;

  notes("contractNotes", v.renewalNotes);
  notes("contractNotes", v.costNotes);
  delete v.renewalNotes;
  delete v.costNotes;
}

/** Map raw rows (keyed by original header) to canonical import records. */
export function parseRows(headers: string[], raw: RawRow[], firstDataRow = 2): ParseOutput {
  const used = new Set<string>();
  const mappedHeaders = headers.map((header) => {
    const key = matchHeader(header);
    if (key === "ignored") return { header, key };
    if (key && !used.has(key)) { used.add(key); return { header, key }; }
    return { header, key: null };
  });

  const rows: ParsedRow[] = [];
  raw.forEach((r, i) => {
    const values: ParsedRow["values"] = {};
    const extras: Record<string, string> = {};
    const warnings: string[] = [];
    const errors: string[] = [];
    let empty = true;
    for (const { header, key } of mappedHeaders) {
      const v = r[header] ?? null;
      if (v !== null && String(v).trim() !== "") empty = false;
      if (key === "ignored") continue;
      if (key) values[key] = convert(COL_BY_KEY.get(key)!, v, warnings);
      else if (v !== null && String(v).trim() !== "" && header.trim()) extras[header] = v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim();
    }
    if (empty) return;
    if (!values.name) errors.push("Missing application name");
    if (values.renewalDate == null && values.endDate) values.renewalDate = values.endDate;
    deriveValues(values, warnings);
    rows.push({ rowNumber: firstDataRow + i, values, extras, warnings, errors });
  });
  return { mappedHeaders, rows };
}

/** Minimal RFC 4180 CSV parser (quoted fields, embedded commas/newlines). */
export function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(field); out.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); out.push(row); }
  return out.filter((r) => r.some((c) => c.trim() !== ""));
}

/** Find the header row: the first row (of the first 15) containing an application-name column. */
export function locateHeader(grid: Cell[][]): number {
  for (let i = 0; i < Math.min(grid.length, 15); i++) {
    const keys = grid[i].map((c) => (c === null ? null : matchHeader(String(c))));
    if (keys.includes("name") && keys.filter(Boolean).length >= 2) return i;
  }
  return 0;
}

export function gridToRows(grid: Cell[][]): { headers: string[]; rows: RawRow[]; firstDataRow: number } {
  const h = locateHeader(grid);
  const headers = (grid[h] ?? []).map((c, i) => (c === null || String(c).trim() === "" ? `Column ${i + 1}` : String(c).trim()));
  const rows = grid.slice(h + 1).map((r) => Object.fromEntries(headers.map((hd, i) => [hd, r[i] ?? null])));
  return { headers, rows, firstDataRow: h + 2 };
}
