"use client";

import { useState, useTransition } from "react";
import { clearAllAction, clearSamplesAction, loadSamplesAction, type DataResult } from "../actions";
import { buttonStyles } from "@/components/ui";

function useRun() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<DataResult | null>(null);
  const run = (fn: () => Promise<DataResult>) => start(async () => setResult(await fn()));
  return { pending, result, run };
}

function Result({ r }: { r: DataResult | null }) {
  if (!r) return null;
  return <p className={r.ok ? "mt-3 text-sm text-emerald-700" : "mt-3 text-sm text-rose-600"}>{r.message}</p>;
}

export function SampleButtons({ sampleCount }: { sampleCount: number }) {
  const { pending, result, run } = useRun();
  const [confirm, setConfirm] = useState(false);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button className={buttonStyles.secondary} disabled={pending} onClick={() => run(loadSamplesAction)}>Load sample data</button>
        {sampleCount > 0 && (!confirm ? (
          <button className={buttonStyles.danger} disabled={pending} onClick={() => setConfirm(true)}>Remove {sampleCount} sample applications</button>
        ) : (
          <>
            <button className={buttonStyles.danger} disabled={pending} onClick={() => { setConfirm(false); run(clearSamplesAction); }}>{pending ? "Removing…" : "Yes, remove sample data"}</button>
            <button className={buttonStyles.ghost} onClick={() => setConfirm(false)}>Cancel</button>
          </>
        ))}
      </div>
      <Result r={result} />
    </div>
  );
}

export function ClearAll() {
  const { pending, result, run } = useRun();
  const [text, setText] = useState("");
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder='Type "DELETE ALL"' className="rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-rose-600" />
        <button className={buttonStyles.danger} disabled={pending || text !== "DELETE ALL"} onClick={() => run(() => clearAllAction(text))}>
          {pending ? "Removing…" : "Delete every application"}
        </button>
      </div>
      <Result r={result} />
    </div>
  );
}
