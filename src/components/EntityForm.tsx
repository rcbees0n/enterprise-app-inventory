"use client";

import { useActionState, useEffect } from "react";
import clsx from "clsx";
import { saveEntity, type FormState, type SaveContext } from "@/app/actions";
import type { ExtraOptions, FieldDef } from "@/lib/entities";
import { humanize, toDateInput } from "@/lib/format";
import { buttonStyles } from "@/components/ui";

const inputCls =
  "block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600";

function Field({ field, value, error, options }: { field: FieldDef; value: unknown; error?: string; options?: { value: string; label: string }[] }) {
  const id = `f-${field.name}`;
  const common = {
    id,
    name: field.name,
    "aria-invalid": Boolean(error) || undefined,
    className: clsx(inputCls, error && "ring-rose-400"),
  };

  if (field.type === "boolean") {
    return (
      <label htmlFor={id} className="flex items-center gap-2.5 self-end rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
        <input id={id} name={field.name} type="checkbox" defaultChecked={Boolean(value)} className="size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600" />
        {field.label}
      </label>
    );
  }

  let control;
  const str = value === null || value === undefined ? "" : String(value);
  switch (field.type) {
    case "textarea":
      control = <textarea {...common} rows={3} defaultValue={str} placeholder={field.placeholder} />;
      break;
    case "select": {
      const opts = options ?? (field.options ?? []).map((o) => ({ value: o, label: humanize(o) }));
      control = (
        <select {...common} defaultValue={str}>
          {!field.required && <option value="">—</option>}
          {opts.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
      break;
    }
    case "date":
      control = <input {...common} type="date" defaultValue={toDateInput(value as Date | string | null)} />;
      break;
    case "number":
      control = <input {...common} type="number" min={0} step={1} defaultValue={str} placeholder={field.placeholder} />;
      break;
    case "money":
      control = (
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">$</span>
          <input {...common} className={clsx(common.className, "pl-7")} inputMode="decimal" defaultValue={str} placeholder="0.00" />
        </div>
      );
      break;
    default:
      control = <input {...common} type={field.type === "email" ? "email" : field.type === "url" ? "url" : "text"} defaultValue={str} placeholder={field.placeholder} />;
  }

  return (
    <div className={field.wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {field.label}
        {field.required && <span className="ml-0.5 text-rose-500">*</span>}
      </label>
      {control}
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : field.help ? <p className="mt-1 text-xs text-slate-500">{field.help}</p> : null}
    </div>
  );
}

export function EntityForm({
  ctx, fields, initial = {}, extraOptions = {}, submitLabel = "Save", onSaved, onCancel,
}: {
  ctx: SaveContext;
  fields: FieldDef[];
  initial?: Record<string, unknown>;
  extraOptions?: ExtraOptions;
  submitLabel?: string;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveEntity.bind(null, ctx), { ok: false });

  useEffect(() => {
    if (state.ok && state.savedAt) onSaved?.();
  }, [state, onSaved]);

  // After a failed submit, show what the user typed (React resets forms after an action).
  const current = (f: FieldDef): unknown => {
    if (!state.values) return initial[f.name];
    if (f.type === "boolean") return state.values[f.name] === "on";
    return state.values[f.name] ?? "";
  };

  return (
    <form action={action} noValidate className="space-y-5">
      {state.message && !state.ok && (
        <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{state.message}</div>
      )}
      <div key={state.attempt ?? 0} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <Field key={f.name} field={f} value={current(f)} error={state.errors?.[f.name]} options={extraOptions[f.name]} />
        ))}
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        {onCancel && (
          <button type="button" className={buttonStyles.secondary} onClick={onCancel}>Cancel</button>
        )}
        <button type="submit" className={buttonStyles.primary} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
