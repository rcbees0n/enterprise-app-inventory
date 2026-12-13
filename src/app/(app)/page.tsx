import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, Boxes, CalendarClock, DollarSign, Plus, Search, UserX } from "lucide-react";
import { AppType, Criticality, LifecycleStatus } from "@prisma/client";
import { requireUser } from "@/lib/session";
import { dashboardStats, listApplications, nextRenewal } from "@/lib/queries";
import { daysUntil, formatDate, formatMoney, humanize } from "@/lib/format";
import { Badge, Card, EmptyState, EnumBadge, PageHeader, StatCard, Table, Td, Th, buttonStyles } from "@/components/ui";

export const metadata: Metadata = { title: "Applications" };

function RenewalCell({ date }: { date: Date | null }) {
  if (!date) return <span className="text-slate-400">—</span>;
  const days = daysUntil(date)!;
  const tone = days < 0 ? "red" : days <= 30 ? "red" : days <= 90 ? "amber" : "slate";
  return (
    <div>
      <div className="text-slate-900">{formatDate(date)}</div>
      <Badge tone={tone} className="mt-1">{days < 0 ? `${-days}d overdue` : `in ${days}d`}</Badge>
    </div>
  );
}

export default async function ApplicationsPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const filters = { q: pick("q"), status: pick("status"), type: pick("type"), criticality: pick("criticality") };
  const [apps, stats] = await Promise.all([listApplications(filters), dashboardStats()]);
  const filtered = Object.values(filters).some(Boolean);

  const select = (name: string, label: string, values: string[]) => (
    <select name={name} defaultValue={filters[name as keyof typeof filters] ?? ""} className="rounded-lg border-0 py-2 pl-3 pr-8 text-sm text-slate-700 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600">
      <option value="">{label}</option>
      {values.map((v) => (
        <option key={v} value={v}>{humanize(v)}</option>
      ))}
    </select>
  );

  return (
    <>
      <PageHeader
        title="Applications"
        description="Every commercial, SaaS and in-house application the Enterprise Services unit supports."
        actions={
          user.perms.canEdit && (
            <Link href="/applications/new" className={buttonStyles.primary}>
              <Plus className="size-4" /> Add application
            </Link>
          )
        }
      />

      {stats.sample > 0 && user.perms.canAdmin && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          <span>{stats.sample} sample applications are loaded so you can explore. Remove them before loading your real data.</span>
          <Link href="/admin/data" className="font-medium text-indigo-700 hover:underline">Manage data →</Link>
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Applications" value={stats.total} hint={`${stats.active} active`} icon={<Boxes className="size-5" />} />
        <StatCard label="Renewals in 90 days" value={stats.renewals} hint={<Link href="/renewals" className="text-indigo-600 hover:underline">View renewal calendar</Link>} icon={<CalendarClock className="size-5" />} tone="amber" />
        <StatCard label="Annual contract spend" value={formatMoney(stats.annualSpend)} hint="Active and pending contracts" icon={<DollarSign className="size-5" />} tone="green" />
        <StatCard
          label="Data gaps"
          value={stats.missingOwner + stats.missingContract}
          hint={`${stats.missingOwner} without a business owner · ${stats.missingContract} without a contract`}
          icon={<AlertTriangle className="size-5" />}
          tone="red"
        />
      </div>

      <Card>
        <form className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4" role="search">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={filters.q}
              placeholder="Search by name, vendor, category, department or owner…"
              className="w-full rounded-lg border-0 py-2 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          {select("status", "All statuses", Object.values(LifecycleStatus))}
          {select("type", "All types", Object.values(AppType))}
          {select("criticality", "All criticality", Object.values(Criticality))}
          <button className={buttonStyles.secondary}>Filter</button>
          {filtered && <Link href="/" className={buttonStyles.ghost}>Clear</Link>}
        </form>

        {apps.length === 0 ? (
          <EmptyState
            icon={<Boxes className="size-6" />}
            title={filtered ? "No applications match these filters" : "No applications yet"}
            description={filtered ? "Try a different search or clear the filters." : "Add one by hand, or import your existing tracker spreadsheet."}
            action={!filtered && user.perms.canAdmin ? <Link href="/admin/import" className={buttonStyles.primary}>Import spreadsheet</Link> : undefined}
          />
        ) : (
          <Table>
            <thead className="bg-slate-50/60">
              <tr>
                <Th>Application</Th>
                <Th>Type</Th>
                <Th>Status</Th>
                <Th>Criticality</Th>
                <Th>Business owner</Th>
                <Th>Next renewal</Th>
                <Th className="text-right">Annual cost</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.map((a) => {
                const cost = a.contracts.filter((c) => c.status !== "CANCELLED" && c.status !== "EXPIRED").reduce((s, c) => s + Number(c.annualCost ?? 0), 0);
                const owner = a.contacts[0]?.name;
                return (
                  <tr key={a.id} className="group hover:bg-slate-50">
                    <Td>
                      <Link href={`/applications/${a.id}`} className="font-medium text-slate-900 group-hover:text-indigo-600">
                        {a.name}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {[a.vendor ?? "In-house", a.category].filter(Boolean).join(" · ")}
                        {a.isSample && <Badge className="ml-2" tone="slate">Sample</Badge>}
                      </div>
                    </Td>
                    <Td><EnumBadge value={a.appType} /></Td>
                    <Td><EnumBadge value={a.lifecycleStatus} /></Td>
                    <Td><EnumBadge value={a.criticality} /></Td>
                    <Td>{owner ?? <span className="inline-flex items-center gap-1 text-rose-600"><UserX className="size-3.5" /> Missing</span>}</Td>
                    <Td><RenewalCell date={nextRenewal(a.contracts)} /></Td>
                    <Td className="text-right tabular-nums">{cost ? formatMoney(cost) : <span className="text-slate-400">—</span>}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          Showing {apps.length} of {stats.total} applications
        </div>
      </Card>
    </>
  );
}
