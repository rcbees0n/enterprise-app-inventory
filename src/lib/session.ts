import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { permissionsFor, rolesFromAppRoles, rolesFromGroups, type Permissions, type Role } from "@/lib/roles";
import { findUserByIdentity } from "@/lib/users";

export interface CurrentUser {
  name: string;
  email: string;
  roles: Role[];
  perms: Permissions;
  isDevLogin: boolean;
}

interface Identity {
  provider?: string;
  userName?: string;
  oid?: string | null;
  appRoles?: string[];
  devRole?: Role | null;
}

/**
 * Resolve the signed-in user on every request. Roles are recomputed from the
 * database each time so SCIM deprovisioning or group changes apply immediately.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const identity = (session as unknown as { identity?: Identity } | null)?.identity;
  if (!session?.user || !identity?.userName) return null;

  if (identity.provider === "dev") {
    const roles = [identity.devRole ?? "VIEWER"] as Role[];
    return {
      name: session.user.name ?? identity.userName,
      email: identity.userName,
      roles,
      perms: permissionsFor(roles),
      isDevLogin: true,
    };
  }

  const record = await findUserByIdentity({
    userName: identity.userName,
    email: session.user.email,
    oid: identity.oid,
  });
  if (record && !record.active) return null;

  const groupNames = record?.groups.map((m) => m.group.displayName) ?? [];
  const roles = [...new Set([...rolesFromAppRoles(identity.appRoles), ...rolesFromGroups(groupNames)])];
  return {
    name: record?.displayName ?? session.user.name ?? identity.userName,
    email: identity.userName,
    roles,
    perms: permissionsFor(roles),
    isDevLogin: false,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (!user.perms.canView) redirect("/access-denied");
  return user;
}

export async function requirePermission(perm: keyof Permissions): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.perms[perm]) redirect("/access-denied");
  return user;
}
