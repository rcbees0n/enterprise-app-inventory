import Link from "next/link";
import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { Card, CardHeader, EmptyState, PageHeader, buttonStyles } from "@/components/ui";
import { AuditEntry } from "@/components/AuditEntry";

export const metadata: Metadata = { title: "Audit log" };
const PAGE = 50;

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  await requirePermission("canAdmin");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = typeof sp.q === "string" ? sp.q : "";
  const where = q ? { OR: [{ actorEmail: { contains: q, mode: "insensitive" as const } }, { summary: { contains: q, mode: "insensitive" as const } }, { entityType: { contains: q, mode: "insensitive" as const } }] } : {};
  const [entries, total] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    prisma.auditLog.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  return (
    <>
      <PageHeader title="Audit log" description="Every create, update, delete, import and SCIM provisioning event." />
      <Card>
        <CardHeader
          icon={<ScrollText className="size-5" />}
          title={`${total.toLocaleString()} events`}
          actions={
            <form className="flex gap-2">
              <input name="q" defaultValue={q} placeholder="Filter by user, action or record" className="rounded-lg border-0 px-3 py-1.5 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600" />
              <button className={buttonStyles.secondary}>Filter</button>
            </form>
          }
        />
        {entries.length === 0 ? <EmptyState title="No events" /> : <ul className="divide-y divide-slate-100">{entries.map((e) => <AuditEntry key={e.id} entry={e} showApp />)}</ul>}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm">
            <span className="text-slate-500">Page {page} of {pages}</span>
            <div className="flex gap-2">
              {page > 1 && <Link className={buttonStyles.secondary} href={`?q=${encodeURIComponent(q)}&page=${page - 1}`}>Previous</Link>}
              {page < pages && <Link className={buttonStyles.secondary} href={`?q=${encodeURIComponent(q)}&page=${page + 1}`}>Next</Link>}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
