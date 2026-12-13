import type { Metadata } from "next";
import { KeyRound, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/session";
import { groupRoleMap, rolesFromGroups, ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS, APP_ROLE_VALUES } from "@/lib/roles";
import { entraConfigured, requireScimProvisioning, scimEnabled } from "@/lib/config";
import { formatDate } from "@/lib/format";
import { Badge, Card, CardHeader, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui";

export const metadata: Metadata = { title: "Users & roles" };

export default async function UsersPage() {
  await requirePermission("canAdmin");
  const users = await prisma.user.findMany({ orderBy: [{ active: "desc" }, { displayName: "asc" }], include: { groups: { include: { group: true } } } });
  const map = groupRoleMap();
  const status = (ok: boolean, on: string, off: string) => <Badge tone={ok ? "green" : "amber"}>{ok ? on : off}</Badge>;

  return (
    <>
      <PageHeader title="Users & roles" description="Users and groups are provisioned from Microsoft Entra ID via SCIM. Manage membership in Entra, not here." />
      <div className="space-y-6">
        <Card>
          <CardHeader icon={<KeyRound className="size-5" />} title="Identity configuration" />
          <div className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-3">
            <div><div className="mb-1 text-slate-500">Entra ID sign-in</div>{status(entraConfigured(), "Configured", "Not configured")}</div>
            <div><div className="mb-1 text-slate-500">SCIM provisioning endpoint</div>{status(scimEnabled(), "Enabled", "Disabled (no token)")}</div>
            <div><div className="mb-1 text-slate-500">Sign-in restricted to provisioned users</div>{status(requireScimProvisioning(), "Yes", "No")}</div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Roles" description="Assign with Entra App Roles, or map Entra groups to roles with the ROLE_GROUP_* settings." />
          <Table>
            <thead className="bg-slate-50/60"><tr><Th>Role</Th><Th>Access</Th><Th>Entra App Role value</Th><Th>Mapped groups</Th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {ROLES.map((r) => (
                <tr key={r}>
                  <Td className="font-medium text-slate-900">{ROLE_LABELS[r]}</Td>
                  <Td className="max-w-md">{ROLE_DESCRIPTIONS[r]}</Td>
                  <Td><code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{APP_ROLE_VALUES[r]}</code></Td>
                  <Td>{map[r].length ? map[r].map((g) => <Badge key={g} className="mr-1">{g}</Badge>) : <span className="text-slate-400">—</span>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader icon={<Users className="size-5" />} title={`Users (${users.length})`} description="Roles from App Role assignments are applied at sign-in and aren't shown here." />
          {users.length === 0 ? <EmptyState title="No users yet" description="Users appear here once Entra provisions them or they sign in." /> : (
            <Table>
              <thead className="bg-slate-50/60"><tr><Th>User</Th><Th>Status</Th><Th>Source</Th><Th>Groups</Th><Th>Roles from groups</Th><Th>Last sign-in</Th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const groups = u.groups.map((g) => g.group.displayName);
                  return (
                    <tr key={u.id}>
                      <Td><div className="font-medium text-slate-900">{u.displayName ?? u.userName}</div><div className="text-xs text-slate-500">{u.userName}</div></Td>
                      <Td>{u.active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Disabled</Badge>}</Td>
                      <Td>{u.provisioned ? <Badge tone="indigo">SCIM</Badge> : <Badge>Sign-in</Badge>}</Td>
                      <Td>{groups.length ? groups.map((g) => <Badge key={g} className="mr-1">{g}</Badge>) : "—"}</Td>
                      <Td>{rolesFromGroups(groups).map((r) => ROLE_LABELS[r]).join(", ") || "—"}</Td>
                      <Td>{u.lastLoginAt ? formatDate(u.lastLoginAt) : "Never"}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
