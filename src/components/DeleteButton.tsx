"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteEntity } from "@/app/actions";
import type { EntityKey } from "@/lib/entities";
import { buttonStyles } from "@/components/ui";

/** Two-step inline confirmation (no browser dialogs). */
export function DeleteButton({ entity, id, label = "Delete", compact = true }: { entity: EntityKey; id: string; label?: string; compact?: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={compact ? buttonStyles.ghost + " text-slate-400 hover:text-rose-600" : buttonStyles.secondary} aria-label={label} title={label}>
        <Trash2 className="size-4" />
        {!compact && label}
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      {error && <span className="text-xs text-rose-600">{error}</span>}
      <button
        type="button"
        disabled={pending}
        className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-500"
        onClick={() =>
          start(async () => {
            const res = await deleteEntity(entity, id);
            if (res && !res.ok) setError(res.message ?? "Failed");
            else setConfirming(false);
          })
        }
      >
        {pending ? "Deleting…" : "Confirm delete"}
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100">
        Cancel
      </button>
    </span>
  );
}
