import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { baseUrl, paging, scimError, scimHandler, scimJson } from "@/lib/scim/http";
import { parseGroupPatch, type PatchOp } from "@/lib/scim/patch";
import { groupInclude, groupResource, setMembers, SCIM_ACTOR } from "@/lib/scim/service";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = scimHandler<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params;
  const g = await prisma.group.findUnique({ where: { id }, include: groupInclude });
  return g ? scimJson(groupResource(g, baseUrl(req), !paging(req).excluded.includes("members"))) : scimError(404, "Group not found");
});

export const PUT = scimHandler<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params;
  if (!(await prisma.group.findUnique({ where: { id } }))) return scimError(404, "Group not found");
  const body = await req.json();
  await prisma.group.update({ where: { id }, data: { displayName: body.displayName, externalId: body.externalId ?? null } });
  await setMembers(id, { add: [], remove: [], replaceMembers: (body.members ?? []).map((m: { value: string }) => m.value) });
  const g = await prisma.group.findUniqueOrThrow({ where: { id }, include: groupInclude });
  return scimJson(groupResource(g, baseUrl(req)));
});

export const PATCH = scimHandler<Ctx>(async (req, ctx) => {
  const { id } = await ctx.params;
  const group = await prisma.group.findUnique({ where: { id } });
  if (!group) return scimError(404, "Group not found");
  const body = (await req.json()) as { Operations?: PatchOp[] };
  const change = parseGroupPatch(body.Operations ?? []);
  if (change.displayName || change.externalId !== undefined) {
    await prisma.group.update({ where: { id }, data: { displayName: change.displayName || undefined, externalId: change.externalId } });
  }
  await setMembers(id, change);
  if (change.add.length || change.remove.length || change.replaceMembers) {
    await audit(SCIM_ACTOR, { action: "scim", entityType: "Group", entityId: id, summary: `Updated membership of ${change.displayName ?? group.displayName} (+${change.add.length} / -${change.remove.length})` });
  }
  return new Response(null, { status: 204 });
});

export const DELETE = scimHandler<Ctx>(async (_req, ctx) => {
  const { id } = await ctx.params;
  const g = await prisma.group.findUnique({ where: { id } });
  if (!g) return scimError(404, "Group not found");
  await prisma.group.delete({ where: { id } });
  await audit(SCIM_ACTOR, { action: "scim", entityType: "Group", entityId: id, summary: `Deprovisioned group ${g.displayName}` });
  return new Response(null, { status: 204 });
});
