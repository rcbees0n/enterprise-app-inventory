import { prisma } from "@/lib/db";

export interface Identity {
  userName: string;
  email?: string | null;
  oid?: string | null;
}

/** Match a signed-in identity to a (possibly SCIM-provisioned) user record. */
export function findUserByIdentity({ userName, email, oid }: Identity) {
  const or: object[] = [{ userName: { equals: userName, mode: "insensitive" } }];
  if (email) or.push({ email: { equals: email, mode: "insensitive" } });
  if (oid) or.push({ externalId: oid });
  return prisma.user.findFirst({
    where: { OR: or },
    include: { groups: { include: { group: true } } },
  });
}
