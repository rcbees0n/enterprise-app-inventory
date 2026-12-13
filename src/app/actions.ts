"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/session";
import { ENTITIES, diffRecords, isEntityKey, parseEntityForm, type EntityKey, type ExtraOptions } from "@/lib/entities";

export interface FormState {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  savedAt?: number;
  /** Submitted values, echoed back on failure so the form keeps what the user typed. */
  values?: Record<string, string>;
  attempt?: number;
}

export interface SaveContext {
  entity: EntityKey;
  id?: string | null;
  applicationId?: string | null;
}

// Prisma delegates share a shape for the operations used here.
type Delegate = {
  findUnique(args: object): Promise<Record<string, unknown> | null>;
  create(args: object): Promise<Record<string, unknown>>;
  update(args: object): Promise<Record<string, unknown>>;
  delete(args: object): Promise<Record<string, unknown>>;
};
const delegate = (key: EntityKey) => (prisma as unknown as Record<string, Delegate>)[ENTITIES[key].model];

async function authorize(entity: EntityKey) {
  const user = await getCurrentUser();
  if (!user) return { user: null, error: "Your session has expired. Sign in again." };
  const def = ENTITIES[entity];
  const allowed = def.security ? user.perms.canEditSecurity : user.perms.canEdit;
  return allowed ? { user, error: null } : { user: null, error: "You don't have permission to make this change." };
}

async function serverOptions(applicationId: string): Promise<ExtraOptions> {
  const servers = await prisma.server.findMany({ where: { applicationId }, select: { id: true, hostname: true }, orderBy: { hostname: "asc" } });
  return { serverId: servers.map((s) => ({ value: s.id, label: s.hostname })) };
}

export async function saveEntity(ctx: SaveContext, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!isEntityKey(ctx.entity)) return { ok: false, message: "Unknown record type." };
  const { user, error } = await authorize(ctx.entity);
  if (!user) return { ok: false, message: error! };

  const def = ENTITIES[ctx.entity];
  const isApp = ctx.entity === "application";
  const applicationId = isApp ? ctx.id ?? null : ctx.applicationId ?? null;
  if (!isApp && !applicationId) return { ok: false, message: "Missing application." };

  const extra = ctx.entity === "portRule" && applicationId ? await serverOptions(applicationId) : {};
  const { data, errors } = parseEntityForm(def, (n) => formData.get(n)?.toString(), extra);
  const echo = () => ({
    values: Object.fromEntries([...formData.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")) as [string, string][]),
    attempt: Date.now(),
  });
  if (Object.keys(errors).length) return { ok: false, errors, message: "Please fix the highlighted fields.", ...echo() };

  const model = delegate(ctx.entity);
  try {
    // The security profile is one-per-application, so it is always an upsert.
    if (ctx.entity === "securityProfile") {
      const before = await prisma.securityProfile.findUnique({ where: { applicationId: applicationId! } });
      const saved = await prisma.securityProfile.upsert({
        where: { applicationId: applicationId! },
        create: { ...(data as object), applicationId: applicationId! },
        update: data as object,
      });
      await audit(user, {
        action: before ? "update" : "create", entityType: def.label, entityId: saved.id, applicationId,
        summary: `${before ? "Updated" : "Added"} security posture`, changes: diffRecords(def, before, saved),
      });
    } else if (ctx.id) {
      const before = await model.findUnique({ where: { id: ctx.id } });
      if (!before || (!isApp && before.applicationId !== applicationId)) return { ok: false, message: "Record not found." };
      const saved = await model.update({ where: { id: ctx.id }, data: { ...data, ...(isApp ? { isSample: before.isSample } : {}) } });
      await audit(user, {
        action: "update", entityType: def.label, entityId: ctx.id, applicationId,
        summary: `Updated ${def.label.toLowerCase()} ${String(saved[def.titleField] ?? "")}`.trim(),
        changes: diffRecords(def, before, saved),
      });
    } else {
      const saved = await model.create({ data: isApp ? data : { ...data, applicationId } });
      const newAppId = isApp ? String(saved.id) : applicationId;
      await audit(user, {
        action: "create", entityType: def.label, entityId: String(saved.id), applicationId: newAppId,
        summary: `Added ${def.label.toLowerCase()} ${String(saved[def.titleField] ?? "")}`.trim(),
        changes: diffRecords(def, null, saved),
      });
      if (isApp) {
        revalidatePath("/", "layout");
        redirect(`/applications/${saved.id}`);
      }
    }
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return { ok: false, message: "An application with this name and vendor already exists.", ...echo() };
    }
    if (e && typeof e === "object" && "digest" in e) throw e; // redirect()
    console.error(e);
    return { ok: false, message: "Could not save. Please try again.", ...echo() };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Saved", savedAt: Date.now() };
}

export async function deleteEntity(entity: EntityKey, id: string): Promise<FormState> {
  if (!isEntityKey(entity)) return { ok: false, message: "Unknown record type." };
  const { user, error } = await authorize(entity);
  if (!user) return { ok: false, message: error! };
  if (entity === "application" && !user.perms.canAdmin) {
    return { ok: false, message: "Only administrators can delete an application." };
  }
  const def = ENTITIES[entity];
  const before = await delegate(entity).findUnique({ where: { id } });
  if (!before) return { ok: false, message: "Record not found." };
  await delegate(entity).delete({ where: { id } });
  await audit(user, {
    action: "delete", entityType: def.label, entityId: id,
    applicationId: entity === "application" ? null : String(before.applicationId),
    summary: `Deleted ${def.label.toLowerCase()} ${String(before[def.titleField] ?? "")}`.trim(),
  });
  revalidatePath("/", "layout");
  if (entity === "application") redirect("/");
  return { ok: true, message: "Deleted" };
}
