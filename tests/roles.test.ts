import { describe, expect, it } from "vitest";
import { permissionsFor, rolesFromAppRoles, rolesFromGroups, groupRoleMap } from "@/lib/roles";

describe("roles", () => {
  it("maps Entra app role claims case-insensitively", () => {
    expect(rolesFromAppRoles(["inventory.security", "Other.Role"])).toEqual(["SECURITY"]);
    expect(rolesFromAppRoles(undefined)).toEqual([]);
  });

  it("maps SCIM groups to roles from env", () => {
    const map = groupRoleMap({ ROLE_GROUP_ADMIN: "EAI-Admins", ROLE_GROUP_SECURITY: "EAI-Security, SecOps" });
    expect(rolesFromGroups(["secops"], map)).toEqual(["SECURITY"]);
    expect(rolesFromGroups(["EAI-Admins", "EAI-Security"], map)).toEqual(["ADMIN", "SECURITY"]);
    expect(rolesFromGroups(["Everyone"], map)).toEqual([]);
  });

  it("keeps the Security tab away from editors and viewers", () => {
    expect(permissionsFor(["EDITOR"])).toMatchObject({ canEdit: true, canViewSecurity: false, canAdmin: false });
    expect(permissionsFor(["VIEWER"])).toMatchObject({ canView: true, canEdit: false, canViewSecurity: false });
    expect(permissionsFor(["SECURITY"])).toMatchObject({ canEdit: false, canViewSecurity: true, canEditSecurity: true });
    expect(permissionsFor(["ADMIN"])).toMatchObject({ canEdit: true, canViewSecurity: true, canAdmin: true });
    expect(permissionsFor([]).canView).toBe(false);
  });
});
