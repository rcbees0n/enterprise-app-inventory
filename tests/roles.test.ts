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

import { entraIssuer } from "@/lib/config";

describe("entraIssuer", () => {
  it("defaults to the US Government (GCC High) authority", () => {
    expect(entraIssuer({ ENTRA_TENANT_ID: "t1" })).toBe("https://login.microsoftonline.us/t1/v2.0");
    expect(entraIssuer({ ENTRA_TENANT_ID: "t1", ENTRA_CLOUD: "public" })).toBe("https://login.microsoftonline.com/t1/v2.0");
    expect(entraIssuer({ AUTH_MICROSOFT_ENTRA_ID_ISSUER: "https://login.microsoftonline.us/t2/v2.0/" })).toBe("https://login.microsoftonline.us/t2/v2.0");
    expect(entraIssuer({})).toBeNull();
    expect(() => entraIssuer({ ENTRA_TENANT_ID: "t", ENTRA_CLOUD: "mars" })).toThrow();
  });
});
