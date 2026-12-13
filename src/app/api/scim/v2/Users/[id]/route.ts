import { prisma } from "@/lib/db";
import { baseUrl, scimError, scimHandler, scimJson } from "@/lib/scim/http";
import { applyUserPatch, userFromResource, type PatchOp } from "@/lib/scim/patch";
import { deleteUser, toState, updateUser, userResource } from "@/lib/scim/service";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

async function find(ctx: Ctx) {
  const { id } = await ctx.params;
  return prisma.user.findFirst({ where: { id, provisioned: true } });
}

export const GET = scimHandler<Ctx>(async (req, ctx) => {
  const user = await find(ctx);
  return user ? scimJson(userResource(user, baseUrl(req))) : scimError(404, "User not found");
});

export const PUT = scimHandler<Ctx>(async (req, ctx) => {
  const before = await find(ctx);
  if (!before) return scimError(404, "User not found");
  const user = await updateUser(before.id, userFromResource(await req.json()), before);
  return scimJson(userResource(user, baseUrl(req)));
});

export const PATCH = scimHandler<Ctx>(async (req, ctx) => {
  const before = await find(ctx);
  if (!before) return scimError(404, "User not found");
  const body = (await req.json()) as { Operations?: PatchOp[] };
  const user = await updateUser(before.id, applyUserPatch(toState(before), body.Operations ?? []), before);
  return scimJson(userResource(user, baseUrl(req)));
});

export const DELETE = scimHandler<Ctx>(async (_req, ctx) => {
  const user = await find(ctx);
  if (!user) return scimError(404, "User not found");
  await deleteUser(user.id);
  return new Response(null, { status: 204 });
});
