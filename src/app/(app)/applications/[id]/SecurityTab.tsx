import { KeyRound, Lock, Network, ShieldCheck } from "lucide-react";
import { ENTITIES } from "@/lib/entities";
import { daysUntil, formatDate, humanize } from "@/lib/format";
import { plain } from "@/lib/serialize";
import { Badge, Card, CardHeader, EmptyState, buttonStyles } from "@/components/ui";
import { FieldGrid } from "@/components/FieldGrid";
import { EntityTable } from "@/components/EntityTable";
import { EntityDialog } from "@/components/EntityDialog";
import type { LoadedApp } from "./data";

function rotationStatus(r: Record<string, unknown>) {
  const exp = daysUntil(r.expiresAt as Date | null);
  if (exp !== null && exp < 0) return <Badge tone="red">Expired</Badge>;
  if (exp !== null && exp <= 30) return <Badge tone="amber">Expires in {exp}d</Badge>;
  if (r.rotationDays && r.lastRotatedAt) {
    const due = daysUntil(new Date((r.lastRotatedAt as Date).getTime() + Number(r.rotationDays) * 86_400_000))!;
    if (due < 0) return <Badge tone="red">Rotation overdue</Badge>;
    if (due <= 14) return <Badge tone="amber">Rotate in {due}d</Badge>;
    return <Badge tone="green">Current</Badge>;
  }
  return <Badge>No policy</Badge>;
}

export function SecurityTab({ app, canEdit }: { app: LoadedApp; canEdit: boolean }) {
  const profile = app.securityProfile;
  const serverOpts = { serverId: app.servers.map((s) => ({ value: s.id, label: s.hostname })) };
  const posture = profile
    ? ([["SSO", profile.ssoEnabled], ["MFA", profile.mfaEnforced], ["PAM", profile.privilegedAccessMgmt], ["Encrypted at rest", profile.encryptionAtRest], ["Encrypted in transit", profile.encryptionInTransit]] as const)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900">
        <Lock className="size-4 shrink-0" />
        Restricted to the Security and Administrator roles. Secrets are never stored here: vault references link to where they are kept.
      </div>

      <Card>
        <CardHeader
          icon={<ShieldCheck className="size-5" />}
          title="Security posture"
          description={profile?.riskRating ? `Risk rating: ${humanize(profile.riskRating)}` : "Not yet assessed"}
          actions={
            canEdit && (
              <EntityDialog
                title="Edit security posture"
                trigger={profile ? "Edit posture" : "Assess posture"}
                triggerClassName={buttonStyles.secondary}
                ctx={{ entity: "securityProfile", applicationId: app.id }}
                fields={ENTITIES.securityProfile.fields}
                initial={profile ? plain(profile) : {}}
              />
            )
          }
        />
        {profile ? (
          <>
            <div className="flex flex-wrap gap-2 px-5 pt-5">
              {posture.map(([label, ok]) => (
                <Badge key={label} tone={ok ? "green" : "red"}>{ok ? "✓" : "✕"} {label}</Badge>
              ))}
              {profile.lastPenTestDate && (daysUntil(profile.lastPenTestDate)! < -365) && <Badge tone="amber">Pen test older than 1 year</Badge>}
            </div>
            <FieldGrid
              fields={ENTITIES.securityProfile.fields}
              record={profile}
              exclude={["ssoEnabled", "mfaEnforced", "privilegedAccessMgmt", "encryptionAtRest", "encryptionInTransit"]}
            />
          </>
        ) : (
          <EmptyState title="No security assessment recorded" description="Capture authentication, encryption, testing dates and compliance scope." />
        )}
      </Card>

      <EntityTable
        entity="portRule"
        title="Open ports & firewall rules"
        description="Network exposure for this application."
        icon={<Network className="size-5" />}
        rows={[...(app.ports ?? [])].sort((a, b) => parseInt(a.port) - parseInt(b.port) || a.port.localeCompare(b.port))}
        columns={["port", "protocol", "direction", "service", "serverId", "source", "justification"]}
        applicationId={app.id}
        canEdit={canEdit}
        extraOptions={serverOpts}
        emptyText="No ports recorded"
        render={{ port: (r) => <span className="font-mono">{String(r.port)}</span> }}
      />

      <EntityTable
        entity="secretReference"
        title="Vault references"
        description="SSH keys, service accounts, certificates and API keys, linked to the vault entry that holds them."
        icon={<KeyRound className="size-5" />}
        rows={app.secretRefs ?? []}
        columns={["name", "secretType", "vaultName", "vaultUrl", "owner", "lastRotatedAt", "expiresAt"]}
        applicationId={app.id}
        canEdit={canEdit}
        emptyText="No vault references recorded"
        render={{
          name: (r) => (
            <div>
              <div>{String(r.name)}</div>
              <div className="mt-1">{rotationStatus(r)}</div>
            </div>
          ),
          lastRotatedAt: (r) => (r.lastRotatedAt ? `${formatDate(r.lastRotatedAt as Date)}${r.rotationDays ? ` (every ${r.rotationDays}d)` : ""}` : "—"),
        }}
      />
    </div>
  );
}
