import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { baseUrl, paging, scimHandler, scimJson } from "@/lib/scim/http";
import { parseFilter, ScimError } from "@/lib/scim/patch";
import { groupInclude, groupResource, groupWhere, listResponse, setMembers, SCIM_ACTOR } from "@/lib/scim/service";

export const dynamic = "force-dynamic";

export const GET = scimHandler(async (req) => {
  const { startIndex, count, filter, excluded } = paging(req);
  const where = groupWhere(parseFilter(filter));
  const [groups, total] = await Promise.all([
    prisma.group.findMany({ where, orderBy: { createdAt: "asc" }, skip: startIndex - 1, take: count, include: groupInclude }),
    prisma.group.count({ where }),
  ]);
  const base = baseUrl(req);
  return scimJson(listResponse(groups.map((g) => groupResource(g, base, !excluded.includes("members"))), total, startIndex));
});

export const POST = scimHandler(async (req) => {
  const body = await req.json();
  const displayName = String(body.displayName ?? "").trim();
  if (!displayName) throw new ScimError(400, "displayName is required", "invalidValue");
  if (await prisma.group.findFirst({ where: { displayName } })) throw new ScimError(409, "Group already exists", "uniqueness");
  const group = await prisma.group.create({ data: { displayName, externalId: body.externalId ?? null } });
  const members = (Array.isArray(body.members) ? body.members : []).map((m: { value: string }) => m.value);
  if (members.length) await setMembers(group.id, { add: members, remove: [] });
  await audit(SCIM_ACTOR, { action: "scim", entityType: "Group", entityId: group.id, summary: `Provisioned group ${displayName}` });
  const full = await prisma.group.findUniqueOrThrow({ where: { id: group.id }, include: groupInclude });
  return scimJson(groupResource(full, baseUrl(req)), 201);
});
