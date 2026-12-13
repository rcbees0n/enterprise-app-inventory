import type { Group, Prisma, User } from "@prisma/client";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { SCHEMA_ENTERPRISE, SCHEMA_GROUP, SCHEMA_USER, ScimError, type Filter, type UserState } from "./patch";
import { SCHEMA_LIST } from "./http";

const ACTOR = { email: "scim@entra-id", name: "Entra ID provisioning" };

export function userResource(u: User, base: string) {
  return {
    schemas: [SCHEMA_USER, SCHEMA_ENTERPRISE],
    id: u.id,
    externalId: u.externalId ?? undefined,
    userName: u.userName,
    active: u.active,
    displayName: u.displayName ?? undefined,
    name: { givenName: u.givenName ?? undefined, familyName: u.familyName ?? undefined, formatted: u.displayName ?? undefined },
    emails: u.email ? [{ value: u.email, type: "work", primary: true }] : [],
    title: u.jobTitle ?? undefined,
    [SCHEMA_ENTERPRISE]: { department: u.department ?? undefined },
    meta: { resourceType: "User", created: u.createdAt.toISOString(), lastModified: u.updatedAt.toISOString(), location: `${base}/Users/${u.id}` },
  };
}

export function groupResource(g: Group & { members?: { user: User }[] }, base: string, includeMembers = true) {
  return {
    schemas: [SCHEMA_GROUP],
    id: g.id,
    externalId: g.externalId ?? undefined,
    displayName: g.displayName,
    ...(includeMembers && { members: (g.members ?? []).map((m) => ({ value: m.user.id, display: m.user.displayName ?? m.user.userName, $ref: `${base}/Users/${m.user.id}` })) }),
    meta: { resourceType: "Group", created: g.createdAt.toISOString(), lastModified: g.updatedAt.toISOString(), location: `${base}/Groups/${g.id}` },
  };
}

export function listResponse(resources: unknown[], total: number, startIndex: number) {
  return { schemas: [SCHEMA_LIST], totalResults: total, startIndex, itemsPerPage: resources.length, Resources: resources };
}

export function userWhere(filters: Filter[]): Prisma.UserWhereInput {
  const where: Prisma.UserWhereInput[] = [];
  for (const f of filters) {
    if (f.attr === "username") where.push({ userName: { equals: f.value, mode: "insensitive" } });
    else if (f.attr === "externalid") where.push({ externalId: f.value });
    else if (f.attr === "id") where.push({ id: f.value });
    else if (f.attr.startsWith("emails")) where.push({ email: { equals: f.value, mode: "insensitive" } });
    else if (f.attr === "displayname") where.push({ displayName: f.value });
    else throw new ScimError(400, `Filtering on ${f.attr} is not supported`, "invalidFilter");
  }
  return { AND: where };
}

export function groupWhere(filters: Filter[]): Prisma.GroupWhereInput {
  const where: Prisma.GroupWhereInput[] = [];
  for (const f of filters) {
    if (f.attr === "displayname") where.push({ displayName: f.value });
    else if (f.attr === "externalid") where.push({ externalId: f.value });
    else if (f.attr === "id") where.push({ id: f.value });
    else if (f.attr === "members" || f.attr === "members.value") where.push({ members: { some: { userId: f.value } } });
    else throw new ScimError(400, `Filtering on ${f.attr} is not supported`, "invalidFilter");
  }
  return { AND: where };
}

export const toState = (u: User): UserState => ({
  userName: u.userName, externalId: u.externalId, active: u.active, displayName: u.displayName,
  givenName: u.givenName, familyName: u.familyName, email: u.email, jobTitle: u.jobTitle, department: u.department,
});

async function assertUnique(state: UserState, exceptId?: string) {
  const clash = await prisma.user.findFirst({
    where: {
      id: exceptId ? { not: exceptId } : undefined,
      OR: [{ userName: { equals: state.userName, mode: "insensitive" } }, ...(state.externalId ? [{ externalId: state.externalId }] : [])],
      provisioned: true,
    },
  });
  if (clash) throw new ScimError(409, "A user with this userName or externalId already exists", "uniqueness");
}

export async function createUser(state: UserState) {
  await assertUnique(state);
  // A user who signed in before being provisioned is adopted rather than duplicated.
  const jit = await prisma.user.findFirst({ where: { userName: { equals: state.userName, mode: "insensitive" }, provisioned: false } });
  const user = jit
    ? await prisma.user.update({ where: { id: jit.id }, data: { ...state, provisioned: true } })
    : await prisma.user.create({ data: { ...state, provisioned: true } });
  await audit(ACTOR, { action: "scim", entityType: "User", entityId: user.id, summary: `Provisioned user ${user.userName}` });
  return user;
}

export async function updateUser(id: string, state: UserState, before: User) {
  await assertUnique(state, id);
  const user = await prisma.user.update({ where: { id }, data: { ...state, provisioned: true } });
  if (before.active !== user.active) {
    await audit(ACTOR, { action: "scim", entityType: "User", entityId: id, summary: `${user.active ? "Enabled" : "Disabled"} user ${user.userName}` });
  }
  return user;
}

export async function deleteUser(id: string) {
  const user = await prisma.user.delete({ where: { id } });
  await audit(ACTOR, { action: "scim", entityType: "User", entityId: id, summary: `Deprovisioned user ${user.userName}` });
}

export async function setMembers(groupId: string, change: { add: string[]; remove: string[]; replaceMembers?: string[] }) {
  if (change.replaceMembers) {
    await prisma.groupMember.deleteMany({ where: { groupId } });
    change.add = [...change.replaceMembers, ...change.add];
  }
  if (change.remove.includes("*")) await prisma.groupMember.deleteMany({ where: { groupId } });
  else if (change.remove.length) await prisma.groupMember.deleteMany({ where: { groupId, userId: { in: change.remove } } });
  if (change.add.length) {
    const existing = await prisma.user.findMany({ where: { id: { in: change.add } }, select: { id: true } });
    await prisma.groupMember.createMany({ data: existing.map((u) => ({ groupId, userId: u.id })), skipDuplicates: true });
  }
}

export const groupInclude = { members: { include: { user: true } } } as const;

export { ACTOR as SCIM_ACTOR };
