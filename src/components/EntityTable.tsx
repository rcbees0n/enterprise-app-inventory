import { Pencil, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ENTITIES, type EntityKey, type ExtraOptions } from "@/lib/entities";
import { plain } from "@/lib/serialize";
import { renderValue } from "@/components/FieldGrid";
import { EntityDialog } from "@/components/EntityDialog";
import { DeleteButton } from "@/components/DeleteButton";
import { Card, CardHeader, EmptyState, Table, Td, Th, buttonStyles } from "@/components/ui";

export function AddButton({ entity, applicationId, extraOptions, label }: { entity: EntityKey; applicationId: string; extraOptions?: ExtraOptions; label?: string }) {
  const def = ENTITIES[entity];
  return (
    <EntityDialog
      title={`Add ${def.label.toLowerCase()}`}
      trigger={<><Plus className="size-4" /> {label ?? `Add ${def.label.toLowerCase()}`}</>}
      triggerClassName={buttonStyles.secondary}
      ctx={{ entity, applicationId }}
      fields={def.fields}
      extraOptions={extraOptions}
    />
  );
}

export function RowActions({ entity, row, applicationId, extraOptions }: { entity: EntityKey; row: Record<string, unknown>; applicationId: string; extraOptions?: ExtraOptions }) {
  const def = ENTITIES[entity];
  return (
    <div className="flex items-center justify-end gap-1">
      <EntityDialog
        title={`Edit ${def.label.toLowerCase()}`}
        trigger={<Pencil className="size-4" />}
        triggerClassName={buttonStyles.ghost + " text-slate-400 hover:text-indigo-600"}
        ctx={{ entity, id: String(row.id), applicationId }}
        fields={def.fields}
        initial={plain(row)}
        extraOptions={extraOptions}
      />
      <DeleteButton entity={entity} id={String(row.id)} />
    </div>
  );
}

export function EntityTable({
  entity, title, description, icon, rows, columns, applicationId, canEdit, extraOptions, emptyText, render = {},
}: {
  entity: EntityKey;
  title: string;
  description?: string;
  icon?: ReactNode;
  rows: Record<string, unknown>[];
  columns: string[];
  applicationId: string;
  canEdit: boolean;
  extraOptions?: ExtraOptions;
  emptyText: string;
  render?: Record<string, (row: Record<string, unknown>) => ReactNode>;
}) {
  const def = ENTITIES[entity];
  const fields = columns.map((c) => def.fields.find((f) => f.name === c)!).filter(Boolean);
  const labels = Object.fromEntries(Object.entries(extraOptions ?? {}).map(([k, v]) => [k, Object.fromEntries(v.map((o) => [o.value, o.label]))]));

  return (
    <Card>
      <CardHeader
        title={<>{title} <span className="ml-1 font-normal text-slate-400">{rows.length}</span></>}
        description={description}
        icon={icon}
        actions={canEdit && <AddButton entity={entity} applicationId={applicationId} extraOptions={extraOptions} />}
      />
      {rows.length === 0 ? (
        <EmptyState title={emptyText} />
      ) : (
        <Table>
          <thead className="bg-slate-50/60">
            <tr>
              {fields.map((f) => <Th key={f.name}>{f.label}</Th>)}
              {canEdit && <Th className="w-24"><span className="sr-only">Actions</span></Th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={String(r.id)} className="hover:bg-slate-50/60">
                {fields.map((f, i) => (
                  <Td key={f.name} className={i === 0 ? "font-medium text-slate-900" : undefined}>
                    {render[f.name] ? render[f.name](r) : renderValue(f, r[f.name], labels[f.name])}
                  </Td>
                ))}
                {canEdit && (
                  <Td><RowActions entity={entity} row={r} applicationId={applicationId} extraOptions={extraOptions} /></Td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
