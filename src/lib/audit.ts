import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { CurrentUser } from "@/lib/session";

export async function audit(
  actor: Pick<CurrentUser, "email" | "name"> | { email: string; name?: string | null },
  entry: {
    action: string;
    entityType: string;
    entityId?: string | null;
    applicationId?: string | null;
    summary?: string;
    changes?: Record<string, unknown> | null;
  },
) {
  await prisma.auditLog.create({
    data: {
      actorEmail: actor.email,
      actorName: actor.name ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      applicationId: entry.applicationId ?? null,
      summary: entry.summary ?? null,
      changes: entry.changes ? (entry.changes as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
  });
}
