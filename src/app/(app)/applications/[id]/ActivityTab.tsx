import { History } from "lucide-react";
import { prisma } from "@/lib/db";
import { ENTITIES } from "@/lib/entities";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { AuditEntry } from "@/components/AuditEntry";

const SECURITY_TYPES = Object.values(ENTITIES).filter((e) => e.security).map((e) => e.label);

export async function ActivityTab({ applicationId, canViewSecurity }: { applicationId: string; canViewSecurity: boolean }) {
  const entries = await prisma.auditLog.findMany({
    where: { applicationId, ...(canViewSecurity ? {} : { entityType: { notIn: SECURITY_TYPES } }) },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <Card>
      <CardHeader icon={<History className="size-5" />} title="Change history" description="Every change to this application, newest first." />
      {entries.length === 0 ? <EmptyState title="No changes recorded yet" /> : (
        <ul className="divide-y divide-slate-100">{entries.map((e) => <AuditEntry key={e.id} entry={e} />)}</ul>
      )}
    </Card>
  );
}
