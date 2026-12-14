"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Upload } from "lucide-react";
import { commitImport, previewImport, type PreviewResult } from "../actions";
import { Badge, Card, CardHeader, buttonStyles } from "@/components/ui";
import { COLUMNS } from "@/lib/import/columns";

const HEADER_LABEL: Record<string, string> = { ...Object.fromEntries(COLUMNS.map((c) => [c.key, c.header])), ignored: "Ignored" };

export function ImportForm() {
  const [preview, previewAction, previewing] = useActionState(previewImport, { ok: false } as PreviewResult);
  const [result, commitAction, committing] = useActionState(commitImport, { ok: false } as PreviewResult);
  // Keep the File in state: React resets the form (and clears the input) after the preview action.
  const [file, setFile] = useState<File | null>(null);
  const fileName = file?.name ?? null;
  const formRef = useRef<HTMLFormElement>(null);

  const counts = preview.rows?.reduce((m, r) => ({ ...m, [r.action]: (m[r.action] ?? 0) + 1 }), {} as Record<string, number>);
  const warnings = preview.rows?.reduce((n, r) => n + r.warnings.length, 0) ?? 0;

  if (result.ok && result.summary) {
    const s = result.summary;
    return (
      <Card className="p-8 text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald-500" />
        <h3 className="mt-3 text-lg font-semibold text-slate-900">Import complete</h3>
        <p className="mt-1 text-sm text-slate-500">
          {s.created} applications created, {s.updated} updated, {s.skipped} skipped · {s.contracts} contracts and {s.contacts} contacts written.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/" className={buttonStyles.primary}>View applications</Link>
          <button className={buttonStyles.secondary} onClick={() => location.reload()}>Import another file</button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader icon={<Upload className="size-5" />} title="1. Upload your tracker" description="Excel (.xlsx) or CSV, up to 10 MB. Nothing is saved until you confirm in step 2." />
        <form ref={formRef} action={previewAction} className="p-5">
          <label className={clsx("flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition", fileName ? "border-indigo-300 bg-indigo-50/50" : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50")}>
            <FileSpreadsheet className="size-8 text-slate-400" />
            <span className="mt-2 text-sm font-medium text-slate-900">{fileName ?? "Choose a file or drag it here"}</span>
            <span className="mt-1 text-xs text-slate-500">Columns are matched automatically (e.g. “Software”, “Owner”, “Expiration Date”, “Annual Cost”)</span>
            <input
              type="file" name="file" accept=".xlsx,.csv" className="sr-only"
              onChange={(e) => { setFile(e.target.files?.[0] ?? null); if (e.target.files?.[0]) formRef.current?.requestSubmit(); }}
            />
          </label>
          {previewing && <p className="mt-3 text-sm text-slate-500">Reading spreadsheet…</p>}
          {!preview.ok && preview.message && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{preview.message}</p>}
        </form>
      </Card>

      {preview.ok && preview.rows && (
        <>
          <Card>
            <CardHeader title="Column mapping" description="How each column in your file will be used. Unrecognized columns are kept in the application's notes." />
            <div className="flex flex-wrap gap-2 p-5">
              {preview.mapping!.map((m) => (
                <Badge key={m.header} tone={m.key ? "indigo" : "slate"}>
                  {m.header} → {m.key ? HEADER_LABEL[m.key] : "Notes"}
                </Badge>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="2. Review and confirm"
              description={`${counts?.create ?? 0} new · ${counts?.update ?? 0} updates · ${counts?.skip ?? 0} skipped · ${warnings} warnings`}
              actions={
                <form action={(fd) => { if (file) fd.set("file", file); return commitAction(fd); }}>
                  <button className={buttonStyles.primary} disabled={committing || !(counts?.create || counts?.update)}>
                    {committing ? "Importing…" : `Import ${(counts?.create ?? 0) + (counts?.update ?? 0)} rows`}
                  </button>
                </form>
              }
            />
            {!result.ok && result.message && <p className="mx-5 mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{result.message}</p>}
            <div className="max-h-[32rem] overflow-y-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm">
                <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr><th className="px-4 py-2">Row</th><th className="px-4 py-2">Application</th><th className="px-4 py-2">Action</th><th className="px-4 py-2">Includes</th><th className="px-4 py-2">Notes</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.rows.map((r) => (
                    <tr key={r.rowNumber}>
                      <td className="px-4 py-2 text-slate-400">{r.rowNumber}</td>
                      <td className="px-4 py-2"><div className="font-medium text-slate-900">{r.name || <span className="text-rose-600">—</span>}</div><div className="text-xs text-slate-500">{r.vendor}</div></td>
                      <td className="px-4 py-2"><Badge tone={r.action === "create" ? "green" : r.action === "update" ? "blue" : "red"}>{r.action === "create" ? "New" : r.action === "update" ? "Update" : "Skip"}</Badge></td>
                      <td className="px-4 py-2 text-xs text-slate-600">{[r.hasContract && "contract", r.contacts && `${r.contacts} contact${r.contacts > 1 ? "s" : ""}`].filter(Boolean).join(", ") || "—"}</td>
                      <td className="px-4 py-2 text-xs">
                        {[...r.errors.map((m) => ({ m, e: true })), ...r.warnings.map((m) => ({ m, e: false }))].map(({ m, e }) => (
                          <div key={m} className={clsx("flex items-start gap-1", e ? "text-rose-600" : "text-amber-700")}><AlertTriangle className="mt-0.5 size-3 shrink-0" />{m}</div>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
