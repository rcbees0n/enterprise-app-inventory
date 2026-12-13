import { Mail, Phone, UserPlus } from "lucide-react";
import { ContactRole } from "@prisma/client";
import { ENTITIES } from "@/lib/entities";
import { humanize } from "@/lib/format";
import { Card, EmptyState, buttonStyles } from "@/components/ui";
import { AddButton, RowActions } from "@/components/EntityTable";
import { EntityDialog } from "@/components/EntityDialog";
import type { LoadedApp } from "./data";

const KEY_ROLES = ["BUSINESS_OWNER", "TECHNICAL_POC", "SUPPORT_POC"] as const;
const ROLE_HELP: Record<string, string> = {
  BUSINESS_OWNER: "Accountable for the application, budget and access approvals.",
  TECHNICAL_POC: "Knows how it is built, configured and integrated.",
  SUPPORT_POC: "First call when something breaks.",
};

export function ContactsTab({ app, canEdit }: { app: LoadedApp; canEdit: boolean }) {
  const others = app.contacts.filter((c) => !(KEY_ROLES as readonly string[]).includes(c.role));
  const card = (c: LoadedApp["contacts"][number]) => (
    <div key={c.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-4">
      <div className="min-w-0">
        <div className="font-medium text-slate-900">{c.name}</div>
        <div className="text-sm text-slate-500">{[c.title, c.organization].filter(Boolean).join(" · ") || humanize(c.role)}</div>
        <div className="mt-2 space-y-1 text-sm">
          {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 text-indigo-600 hover:underline"><Mail className="size-3.5" />{c.email}</a>}
          {c.phone && <div className="flex items-center gap-1.5 text-slate-600"><Phone className="size-3.5" />{c.phone}</div>}
          {c.notes && <p className="text-slate-500">{c.notes}</p>}
        </div>
      </div>
      {canEdit && <RowActions entity="contact" row={c} applicationId={app.id} />}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {KEY_ROLES.map((role) => {
          const people = app.contacts.filter((c) => c.role === role);
          return (
            <Card key={role} className="flex flex-col">
              <div className="border-b border-slate-100 px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-900">{humanize(role)}</h3>
                <p className="mt-0.5 text-xs text-slate-500">{ROLE_HELP[role]}</p>
              </div>
              <div className="flex-1 space-y-3 p-4">
                {people.length ? people.map(card) : (
                  <div className="rounded-lg border border-dashed border-rose-200 bg-rose-50/40 px-4 py-6 text-center text-sm text-rose-700">Not assigned</div>
                )}
                {canEdit && (
                  <EntityDialog
                    title={`Add ${humanize(role).toLowerCase()}`}
                    trigger={<><UserPlus className="size-4" /> Add</>}
                    triggerClassName={buttonStyles.ghost + " w-full"}
                    ctx={{ entity: "contact", applicationId: app.id }}
                    fields={ENTITIES.contact.fields}
                    initial={{ role }}
                  />
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Other contacts</h3>
            <p className="mt-0.5 text-xs text-slate-500">Executive sponsors, vendor account managers and vendor support.</p>
          </div>
          {canEdit && <AddButton entity="contact" applicationId={app.id} />}
        </div>
        {others.length ? (
          <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">{others.map(card)}</div>
        ) : (
          <EmptyState title="No other contacts" description={`Roles available: ${Object.values(ContactRole).filter((r) => !(KEY_ROLES as readonly string[]).includes(r)).map(humanize).join(", ")}.`} />
        )}
      </Card>
    </div>
  );
}
