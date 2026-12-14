const SMALL = new Set(["and", "of", "or", "to"]);
const ACRONYMS = new Set(["API", "OS", "IP", "SSH", "SSO", "MFA", "DR", "UDP", "TCP", "POC", "SAAS", "PAAS", "IAAS", "URL", "PO"]);

/** MISSION_CRITICAL -> "Mission critical", SAAS -> "SaaS" */
export function humanize(value: string | null | undefined): string {
  if (!value) return "";
  if (value === "SAAS") return "SaaS";
  if (value === "PAAS") return "PaaS";
  if (value === "IAAS") return "IaaS";
  if (value === "TCP_UDP") return "TCP/UDP";
  const words = value.split("_");
  return words
    .map((w, i) => {
      if (ACRONYMS.has(w)) return w;
      const lower = w.toLowerCase();
      if (i > 0 && SMALL.has(lower)) return lower;
      return i === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
    })
    .join(" ");
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

export function toDateInput(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function formatMoney(value: unknown, currency = "USD"): string {
  if (value === null || value === undefined || value === "") return "";
  const n = Number(value);
  if (Number.isNaN(n)) return "";
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
}

export function daysUntil(d: Date | string | null | undefined, now = new Date()): number | null {
  if (!d) return null;
  const date = typeof d === "string" ? new Date(d) : d;
  return Math.ceil((date.getTime() - now.getTime()) / 86_400_000);
}

/** When a renewal decision (or cancellation notice) is due: the recorded date, else the due date minus the notice period. */
export function decisionDeadline(c: { notificationDate?: Date | null; noticePeriodDays?: number | null; renewalDate?: Date | null; endDate?: Date | null }): Date | null {
  if (c.notificationDate) return c.notificationDate;
  const due = c.renewalDate ?? c.endDate;
  return due && c.noticePeriodDays ? new Date(due.getTime() - c.noticePeriodDays * 86_400_000) : null;
}
