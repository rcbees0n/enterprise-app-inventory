import { Cable, Layers, Server } from "lucide-react";
import { formatDate, daysUntil } from "@/lib/format";
import { Badge, EnumBadge } from "@/components/ui";
import { EntityTable } from "@/components/EntityTable";
import type { LoadedApp } from "./data";

export function InstallationTab({ app, canEdit }: { app: LoadedApp; canEdit: boolean }) {
  return (
    <div className="space-y-6">
      <EntityTable
        entity="server"
        title="Servers"
        description="Hosts that run this application, by environment."
        icon={<Server className="size-5" />}
        rows={app.servers}
        columns={["hostname", "environment", "serverRole", "os", "ipAddress", "location"]}
        applicationId={app.id}
        canEdit={canEdit}
        emptyText="No servers recorded (SaaS applications may have none)"
        render={{
          hostname: (r) => (
            <div>
              <div className="font-mono text-[13px]">{String(r.hostname)}</div>
              <div className="text-xs font-normal text-slate-500">
                {[r.cpuCores && `${r.cpuCores} vCPU`, r.memoryGb && `${r.memoryGb} GB RAM`, r.storageGb && `${r.storageGb} GB disk`, r.isVirtual ? "VM" : "Physical"].filter(Boolean).join(" · ")}
              </div>
            </div>
          ),
          os: (r) => [r.os, r.osVersion].filter(Boolean).join(" ") || "—",
          environment: (r) => <EnumBadge value={String(r.environment)} />,
          ipAddress: (r) => <span className="font-mono text-[13px]">{String(r.ipAddress ?? "—")}</span>,
        }}
      />
      <EntityTable
        entity="component"
        title="Components"
        description="Databases, middleware, runtimes, agents and clients the application depends on."
        icon={<Layers className="size-5" />}
        rows={app.components}
        columns={["name", "componentType", "version", "vendor", "endOfSupport"]}
        applicationId={app.id}
        canEdit={canEdit}
        emptyText="No components recorded"
        render={{
          endOfSupport: (r) => {
            if (!r.endOfSupport) return <span className="text-slate-400">—</span>;
            const d = daysUntil(r.endOfSupport as Date)!;
            return (
              <span className="inline-flex items-center gap-2">
                {formatDate(r.endOfSupport as Date)}
                {d < 0 ? <Badge tone="red">Unsupported</Badge> : d < 180 ? <Badge tone="amber">Ending soon</Badge> : null}
              </span>
            );
          },
        }}
      />
      <EntityTable
        entity="integration"
        title="Integrations & APIs"
        description="Interfaces to and from other systems."
        icon={<Cable className="size-5" />}
        rows={app.integrations}
        columns={["name", "direction", "protocol", "targetSystem", "authMethod", "frequency"]}
        applicationId={app.id}
        canEdit={canEdit}
        emptyText="No integrations recorded"
      />
    </div>
  );
}
