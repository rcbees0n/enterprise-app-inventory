/**
 * Role model.
 *
 * Roles come from two places, and a user gets the union of both:
 *  1. Entra ID App Roles, delivered in the `roles` claim of the ID token
 *     (values listed in APP_ROLE_VALUES below).
 *  2. Entra groups provisioned through SCIM, mapped to roles by display name
 *     with the ROLE_GROUP_* environment variables.
 */
export const ROLES = ["ADMIN", "EDITOR", "SECURITY", "VIEWER"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrator",
  EDITOR: "Editor",
  SECURITY: "Security",
  VIEWER: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ADMIN: "Everything, including the Security tab, imports, data management, users and the audit log.",
  EDITOR: "View and edit applications, contacts, contracts and installation details. No Security tab.",
  SECURITY: "View everything and edit the Security tab (ports, vault links, security posture).",
  VIEWER: "Read-only access to everything except the Security tab.",
};

/** App Role values to define on the Entra app registration. */
export const APP_ROLE_VALUES: Record<Role, string> = {
  ADMIN: "Inventory.Admin",
  EDITOR: "Inventory.Editor",
  SECURITY: "Inventory.Security",
  VIEWER: "Inventory.Viewer",
};

export function rolesFromAppRoles(claims: readonly string[] | undefined | null): Role[] {
  if (!claims) return [];
  const out = new Set<Role>();
  for (const role of ROLES) {
    if (claims.some((c) => c.toLowerCase() === APP_ROLE_VALUES[role].toLowerCase())) out.add(role);
  }
  return [...out];
}

export function groupRoleMap(env: Record<string, string | undefined> = process.env): Record<Role, string[]> {
  const read = (key: string) =>
    (env[key] ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  return {
    ADMIN: read("ROLE_GROUP_ADMIN"),
    EDITOR: read("ROLE_GROUP_EDITOR"),
    SECURITY: read("ROLE_GROUP_SECURITY"),
    VIEWER: read("ROLE_GROUP_VIEWER"),
  };
}

export function rolesFromGroups(
  groupNames: readonly string[],
  map: Record<Role, string[]> = groupRoleMap(),
): Role[] {
  const names = groupNames.map((g) => g.toLowerCase());
  return ROLES.filter((role) => map[role].some((g) => names.includes(g)));
}

export interface Permissions {
  canView: boolean;
  canEdit: boolean;
  canViewSecurity: boolean;
  canEditSecurity: boolean;
  canAdmin: boolean;
}

export function permissionsFor(roles: readonly Role[]): Permissions {
  const has = (r: Role) => roles.includes(r);
  const admin = has("ADMIN");
  return {
    canView: roles.length > 0,
    canEdit: admin || has("EDITOR"),
    canViewSecurity: admin || has("SECURITY"),
    canEditSecurity: admin || has("SECURITY"),
    canAdmin: admin,
  };
}
