import { FileText } from "lucide-react";
import { ENTITIES } from "@/lib/entities";
import { daysUntil, decisionDeadline, formatDate, formatMoney, humanize } from "@/lib/format";
import { Badge, Card, CardHeader, EmptyState, EnumBadge } from "@/components/ui";
import { FieldGrid } from "@/components/FieldGrid";
import { AddButton, RowActions } from "@/components/EntityTable";
import type { LoadedApp } from "./data";

function Utilization({ owned, used }: { owned: number | null; used: number | null }) {
  if (!owned) return null;
  const pct = Math.round(((used ?? 0) / owned) * 100);
  const color = pct > 100 ? "bg-rose-500" : pct >= 90 ? "bg-amber-500" : pct < 50 ? "bg-sky-500" : "bg-emerald-500";
  const note = pct > 100 ? "Over-deployed: true-up risk" : pct >= 90 ? "Near capacity: plan for growth at renewal" : pct < 50 ? "Under-used: right-size at renewal" : "Healthy utilization";
  return (
    <div className="rounded-lg bg-slate-50 p-4">
      <div className="mb-2 flex items-baseline justify-between text-sm">
        <span className="font-medium text-slate-700">License utilization</span>
        <span className="tabular-nums text-slate-900">{(used ?? 0).toLocaleString()} / {owned.toLocaleString()} ({pct}%)</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-slate-500">{note}</p>
    </div>
  );
}

export function ContractsTab({ app, canEdit }: { app: LoadedApp; canEdit: boolean }) {
  if (app.contracts.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<FileText className="size-6" />}
          title="No contracts recorded"
          description={app.appType === "BESPOKE" || app.appType === "PROPRIETARY" ? "In-house applications often have no vendor contract." : "Add the license or subscription agreement for this application."}
          action={canEdit && <AddButton entity="contract" applicationId={app.id} />}
        />
      </Card>
    );
  }
  return (
    <div className="space-y-6">
      {canEdit && <div className="flex justify-end"><AddButton entity="contract" applicationId={app.id} label="Add another contract" /></div>}
      {app.contracts.map((c) => {
        const days = daysUntil(c.renewalDate ?? c.endDate);
        const noticeBy = decisionDeadline(c);
        return (
          <Card key={c.id}>
            <CardHeader
              icon={<FileText className="size-5" />}
              title={<span className="flex flex-wrap items-center gap-2">{c.vendor ?? app.vendor ?? "Contract"} {c.contractNumber && <span className="font-normal text-slate-500">#{c.contractNumber}</span>} <EnumBadge value={c.status} /></span>}
              description={[c.licenseType && humanize(c.licenseType), c.annualCost && `${formatMoney(c.annualCost, c.currency)} / year`].filter(Boolean).join(" · ")}
              actions={canEdit && <RowActions entity="contract" row={c} applicationId={app.id} />}
            />
            <div className="grid grid-cols-1 gap-4 px-5 pt-5 md:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-4">
                <div className="text-sm font-medium text-slate-700">Renewal</div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-900">
                  {formatDate(c.renewalDate ?? c.endDate) || "No date"}
                  {days !== null && <Badge tone={days < 0 ? "red" : days <= 90 ? "amber" : "green"}>{days < 0 ? `${-days} days overdue` : `${days} days away`}</Badge>}
                  {c.autoRenew && <Badge tone="blue">Auto-renews</Badge>}
                  {c.renewalPlan && c.renewalPlan !== "AUTO_RENEW" && <Badge tone={c.renewalPlan === "TERMINATE" ? "red" : c.renewalPlan === "RENEW" ? "green" : "amber"}>Plan: {humanize(c.renewalPlan)}</Badge>}
                </div>
                {noticeBy && <p className="mt-1.5 text-xs text-slate-500">Renewal decision / notice due by {formatDate(noticeBy)}{!c.notificationDate && ` (${c.noticePeriodDays} days)`}</p>}
                {c.notifyContacts && <p className="mt-1 text-xs text-slate-500">Notify: {c.notifyContacts}</p>}
              </div>
              <Utilization owned={c.licenseQuantity} used={c.licensesInUse} />
            </div>
            <FieldGrid fields={ENTITIES.contract.fields} record={c} currency={c.currency} exclude={["status"]} />
          </Card>
        );
      })}
    </div>
  );
}
