import Link from "next/link";
import type { Metadata } from "next";
import clsx from "clsx";
import { CalendarClock } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { daysUntil, decisionDeadline, formatDate, formatMoney, humanize } from "@/lib/format";
import { Badge, Card, EmptyState, EnumBadge, PageHeader, Table, Td, Th } from "@/components/ui";

export const metadata: Metadata = { title: "Renewals" };

const WINDOWS = [30, 90, 180, 365] as const;

export default async function RenewalsPage({ searchParams }: PageProps<"/renewals">) {
  await requireUser();
  const sp = await searchParams;
  const windowDays = WINDOWS.includes(Number(sp.within) as (typeof WINDOWS)[number]) ? Number(sp.within) : 180;
  const now = new Date();
  const until = new Date(now.getTime() + windowDays * 86_400_000);

  const contracts = await prisma.contract.findMany({
    where: {
      status: { in: ["ACTIVE", "PENDING_RENEWAL", "EXPIRED"] },
      OR: [{ renewalDate: { lte: until } }, { renewalDate: null, endDate: { lte: until } }],
      application: { lifecycleStatus: { not: "RETIRED" } },
    },
    include: {
      application: {
        select: { id: true, name: true, vendor: true, criticality: true, contacts: { where: { role: "BUSINESS_OWNER" }, select: { name: true }, take: 1 } },
      },
    },
  });
  const rows = contracts
    .map((c) => ({ ...c, due: (c.renewalDate ?? c.endDate)! }))
    .filter((c) => c.due && (c.status !== "EXPIRED" || daysUntil(c.due)! > -90))
    .sort((a, b) => a.due.getTime() - b.due.getTime());
  const total = rows.reduce((s, r) => s + Number(r.annualCost ?? 0), 0);

  return (
    <>
      <PageHeader
        title="Renewals"
        description="Contracts, subscriptions and warranties coming up for renewal, with cancellation notice deadlines."
        actions={
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
            {WINDOWS.map((w) => (
              <Link key={w} href={`/renewals?within=${w}`} className={clsx("rounded-md px-3 py-1.5 text-sm font-medium", w === windowDays ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100")}>
                {w === 365 ? "1 year" : `${w} days`}
              </Link>
            ))}
          </div>
        }
      />
      <Card>
        <div className="flex flex-wrap gap-6 border-b border-slate-100 px-5 py-4 text-sm">
          <div><span className="text-slate-500">Renewals due:</span> <span className="font-semibold">{rows.length}</span></div>
          <div><span className="text-slate-500">Annual value up for renewal:</span> <span className="font-semibold">{formatMoney(total)}</span></div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<CalendarClock className="size-6" />} title={`Nothing due in the next ${windowDays} days`} />
        ) : (
          <Table>
            <thead className="bg-slate-50/60">
              <tr>
                <Th>Due</Th><Th>Application</Th><Th>Contract</Th><Th>Business owner</Th><Th>Decision due</Th><Th className="text-right">Annual cost</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const d = daysUntil(r.due)!;
                const notice = decisionDeadline(r);
                const nd = notice ? daysUntil(notice)! : null;
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <Td>
                      <div className="font-medium text-slate-900">{formatDate(r.due)}</div>
                      <Badge className="mt-1" tone={d < 0 ? "red" : d <= 30 ? "red" : d <= 90 ? "amber" : "slate"}>{d < 0 ? `${-d}d overdue` : `in ${d}d`}</Badge>
                    </Td>
                    <Td>
                      <Link href={`/applications/${r.application.id}?tab=contracts`} className="font-medium text-indigo-600 hover:underline">{r.application.name}</Link>
                      <div className="mt-1"><EnumBadge value={r.application.criticality} /></div>
                    </Td>
                    <Td>
                      <div>{r.vendor ?? r.application.vendor ?? "—"} {r.contractNumber && <span className="text-slate-500">#{r.contractNumber}</span>}</div>
                      <div className="mt-1 flex gap-1">{r.licenseType && <Badge>{humanize(r.licenseType)}</Badge>}{r.autoRenew && <Badge tone="blue">Auto-renews</Badge>}{r.renewalPlan && r.renewalPlan !== "AUTO_RENEW" && <Badge tone={r.renewalPlan === "TERMINATE" ? "red" : "amber"}>{humanize(r.renewalPlan)}</Badge>}</div>
                    </Td>
                    <Td>{r.application.contacts[0]?.name ?? <span className="text-rose-600">Missing</span>}</Td>
                    <Td>{notice ? <span className={clsx(nd! < 0 && "text-rose-600", nd! >= 0 && nd! <= 30 && "font-medium text-amber-700")}>{formatDate(notice)}{nd! < 0 && " (passed)"}</span> : <span className="text-slate-400">—</span>}</Td>
                    <Td className="text-right tabular-nums">{formatMoney(r.annualCost, r.currency) || "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
