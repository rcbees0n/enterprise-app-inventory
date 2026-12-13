"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { EntityForm } from "@/components/EntityForm";
import type { SaveContext } from "@/app/actions";
import type { ExtraOptions, FieldDef } from "@/lib/entities";

export function EntityDialog({
  title, trigger, triggerClassName, ctx, fields, initial, extraOptions,
}: {
  title: string;
  trigger: ReactNode;
  triggerClassName?: string;
  ctx: SaveContext;
  fields: FieldDef[];
  initial?: Record<string, unknown>;
  extraOptions?: ExtraOptions;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [key, setKey] = useState(0);
  const close = useCallback(() => ref.current?.close(), []);

  return (
    <>
      <button
        type="button"
        className={triggerClassName}
        onClick={() => {
          setKey((k) => k + 1); // fresh form state each time
          ref.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        className="m-auto w-[min(48rem,calc(100vw-2rem))] rounded-2xl p-0 shadow-2xl backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm"
        onClick={(e) => e.target === ref.current && close()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button type="button" onClick={close} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">
          <EntityForm key={key} ctx={ctx} fields={fields} initial={initial} extraOptions={extraOptions} onSaved={close} onCancel={close} />
        </div>
      </dialog>
    </>
  );
}
