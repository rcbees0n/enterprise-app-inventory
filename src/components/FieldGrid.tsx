import type { FieldDef } from "@/lib/entities";
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { EnumBadge } from "@/components/ui";
import { Check, ExternalLink, Minus } from "lucide-react";

export function renderValue(field: FieldDef, value: unknown, labels?: Record<string, string>, currency?: string) {
  if (field.type === "boolean") {
    return value ? (
      <span className="inline-flex items-center gap-1 text-emerald-700"><Check className="size-4" /> Yes</span>
    ) : (
      <span className="inline-flex items-center gap-1 text-slate-400"><Minus className="size-4" /> No</span>
    );
  }
  if (value === null || value === undefined || value === "") return <span className="text-slate-400">—</span>;
  switch (field.type) {
    case "date":
      return formatDate(value as Date);
    case "money":
      return formatMoney(value, currency);
    case "number":
      return Number(value).toLocaleString();
    case "url":
      return (
        <a href={String(value)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-indigo-600 hover:underline">
          {String(value).replace(/^https?:\/\//, "").slice(0, 60)} <ExternalLink className="size-3.5 shrink-0" />
        </a>
      );
    case "email":
      return <a href={`mailto:${value}`} className="text-indigo-600 hover:underline">{String(value)}</a>;
    case "select":
      if (labels?.[String(value)]) return labels[String(value)];
      return field.options?.length ? <EnumBadge value={String(value)} /> : humanize(String(value));
    case "textarea":
      return <span className="whitespace-pre-wrap">{String(value)}</span>;
    default:
      return String(value);
  }
}

export function FieldGrid({ fields, record, exclude = [], currency }: { fields: FieldDef[]; record: Record<string, unknown>; exclude?: string[]; currency?: string }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-5 px-5 py-5 sm:grid-cols-2 lg:grid-cols-3">
      {fields
        .filter((f) => !exclude.includes(f.name))
        .map((f) => (
          <div key={f.name} className={f.wide ? "sm:col-span-2 lg:col-span-3" : undefined}>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{f.label}</dt>
            <dd className="mt-1 text-sm text-slate-900">{renderValue(f, record[f.name], undefined, currency)}</dd>
          </div>
        ))}
    </dl>
  );
}
