import { describe, expect, it } from "vitest";
import { applyUserPatch, parseFilter, parseGroupPatch, userFromResource, SCHEMA_ENTERPRISE } from "@/lib/scim/patch";

const base = userFromResource({
  userName: "Alex.Morgan@example.com", externalId: "alexm", displayName: "Alex Morgan",
  emails: [{ value: "alex@example.com", type: "work", primary: true }], name: { givenName: "Alex", familyName: "Morgan" },
});

describe("SCIM users", () => {
  it("normalizes a created user", () => {
    expect(base).toMatchObject({ userName: "alex.morgan@example.com", active: true, email: "alex@example.com", givenName: "Alex" });
    expect(() => userFromResource({})).toThrow(/userName/);
  });

  it("applies Entra-style PATCH operations", () => {
    const next = applyUserPatch(base, [
      { op: "Replace", path: "active", value: "False" },
      { op: "Add", path: 'emails[type eq "work"].value', value: "alex.m@example.com" },
      { op: "Replace", path: `${SCHEMA_ENTERPRISE}:department`, value: "InfoSec" },
      { op: "replace", value: { displayName: "Alexandra Morgan", "name.familyName": "Morgan-Lee" } },
      { op: "Add", path: "phoneNumbers[type eq \"work\"].value", value: "555" },
    ]);
    expect(next).toMatchObject({ active: false, email: "alex.m@example.com", department: "InfoSec", displayName: "Alexandra Morgan", familyName: "Morgan-Lee" });
  });

  it("rejects unknown ops", () => {
    expect(() => applyUserPatch(base, [{ op: "move", path: "x" }])).toThrow();
  });
});

describe("SCIM groups", () => {
  it("parses member add/remove forms", () => {
    const c = parseGroupPatch([
      { op: "Add", path: "members", value: [{ value: "u1" }, { value: "u2" }] },
      { op: "Remove", path: 'members[value eq "u3"]' },
      { op: "Remove", path: "members", value: [{ value: "u4" }] },
      { op: "Replace", path: "displayName", value: "New Name" },
    ]);
    expect(c).toMatchObject({ add: ["u1", "u2"], remove: ["u3", "u4"], displayName: "New Name" });
    expect(parseGroupPatch([{ op: "Replace", path: "members", value: [{ value: "a" }] }]).replaceMembers).toEqual(["a"]);
  });

  it("parses filters", () => {
    expect(parseFilter('id eq "g1" and members eq "u1"')).toEqual([{ attr: "id", value: "g1" }, { attr: "members", value: "u1" }]);
    expect(() => parseFilter('title co "x"')).toThrow();
    expect(parseFilter(null)).toEqual([]);
  });
});
