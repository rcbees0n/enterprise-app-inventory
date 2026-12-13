import { prisma } from "@/lib/db";
import { baseUrl, paging, scimHandler, scimJson } from "@/lib/scim/http";
import { parseFilter, userFromResource } from "@/lib/scim/patch";
import { createUser, listResponse, userResource, userWhere } from "@/lib/scim/service";

export const dynamic = "force-dynamic";

export const GET = scimHandler(async (req) => {
  const { startIndex, count, filter } = paging(req);
  const where = { ...userWhere(parseFilter(filter)), provisioned: true };
  const [users, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { createdAt: "asc" }, skip: startIndex - 1, take: count }),
    prisma.user.count({ where }),
  ]);
  const base = baseUrl(req);
  return scimJson(listResponse(users.map((u) => userResource(u, base)), total, startIndex));
});

export const POST = scimHandler(async (req) => {
  const user = await createUser(userFromResource(await req.json()));
  return scimJson(userResource(user, baseUrl(req)), 201);
});
