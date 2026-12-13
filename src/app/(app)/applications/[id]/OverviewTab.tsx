import Link from "next/link";
import { CalendarClock, DollarSign, Server, ShieldAlert, UserRound, Wrench } from "lucide-react";
import { ENTITIES } from "@/lib/entities";
import { daysUntil, formatDate, formatMoney, humanize } from "@/lib/format";
import { nextRenewal } from "@/lib/queries";
import { Card, CardHeader } from "@/components/ui";
import { FieldGrid } from "@/components/FieldGrid";
import type { LoadedApp } from "./data";

function Fact({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: React.ReactNode; href?: string }) {
  const body = (
    <div className="flex items-start gap-3 rounded-lg p-3 transition hover:bg-slate-50">
      <div className="rounded-lg bg-slate-100 p-2 text-slate-500">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className="mt-0.5 truncate text-sm font-medium text-slate-900">{value}</div>
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function OverviewTab({ app, canViewSecurity }: { app: LoadedApp; canViewSecurity: boolean }) {
  const person = (role: string) => app.contacts.find((c) => c.role === role)?.name ?? <span className="text-rose-600">Not assigned</span>;
  const renewal = nextRenewal(app.contracts);
  const days = daysUntil(renewal);
  const cost = app.contracts.filter((c) => c.status === "ACTIVE" || c.status === "PENDING_RENEWAL").reduce((s, c) => s + Number(c.annualCost ?? 0), 0);
  const prod = app.servers.filter((s) => s.environment === "PRODUCTION").length;
  const base = `/applications/${app.id}?tab=`;

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid grid-cols-1 gap-1 p-2 sm:grid-cols-2 lg:grid-cols-3">
          <Fact icon={<UserRound className="size-4" />} label="Business owner" value={person("BUSINESS_OWNER")} href={`${base}contacts`} />
          <Fact icon={<Wrench className="size-4" />} label="Technical POC" value={person("TECHNICAL_POC")} href={`${base}contacts`} />
          <Fact icon={<UserRound className="size-4" />} label="Support POC" value={person("SUPPORT_POC")} href={`${base}contacts`} />
          <Fact
            icon={<CalendarClock className="size-4" />}
            label="Next renewal"
            value={renewal ? `${formatDate(renewal)}${days !== null ? ` (${days < 0 ? `${-days}d overdue` : `in ${days}d`})` : ""}` : "No contract dates"}
            href={`${base}contracts`}
          />
          <Fact icon={<DollarSign className="size-4" />} label="Annual cost" value={cost ? formatMoney(cost) : "—"} href={`${base}contracts`} />
          <Fact
            icon={<Server className="size-4" />}
            label="Footprint"
            value={`${app.servers.length} servers (${prod} prod) · ${app.components.length} components · ${app.integrations.length} integrations`}
            href={`${base}installation`}
          />
          {canViewSecurity && (
            <Fact
              icon={<ShieldAlert className="size-4" />}
              label="Security risk"
              value={app.securityProfile?.riskRating ? humanize(app.securityProfile.riskRating) : "Not assessed"}
              href={`${base}security`}
            />
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Application details" />
        <FieldGrid fields={ENTITIES.application.fields} record={app} />
      </Card>
    </div>
  );
}
