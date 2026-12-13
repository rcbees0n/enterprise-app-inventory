import Link from "next/link";
import type { AuditLog } from "@prisma/client";
import { Badge } from "@/components/ui";

const ACTION_TONE: Record<string, "green" | "blue" | "red" | "violet" | "slate"> = {
  create: "green", update: "blue", delete: "red", import: "violet", scim: "slate",
};

export function AuditEntry({ entry, showApp = false }: { entry: AuditLog; showApp?: boolean }) {
  const changes = (entry.changes ?? {}) as Record<string, { from: string | null; to: string | null }>;
  const keys = Object.keys(changes);
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge tone={ACTION_TONE[entry.action] ?? "slate"}>{entry.action}</Badge>
          <span className="font-medium text-slate-900">{entry.summary ?? `${entry.action} ${entry.entityType}`}</span>
          {showApp && entry.applicationId && (
            <Link href={`/applications/${entry.applicationId}?tab=activity`} className="text-xs text-indigo-600 hover:underline">view application</Link>
          )}
        </div>
        <div className="text-xs text-slate-500">
          {entry.actorName ?? entry.actorEmail} · <time dateTime={entry.createdAt.toISOString()}>{entry.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</time>
        </div>
      </div>
      {keys.length > 0 && entry.action === "update" && (
        <dl className="mt-2 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
          {keys.slice(0, 12).map((k) => (
            <div key={k} className="truncate text-slate-600">
              <span className="font-medium text-slate-700">{k}:</span>{" "}
              <span className="text-slate-400 line-through">{changes[k].from ?? "empty"}</span> → <span>{changes[k].to ?? "empty"}</span>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}
