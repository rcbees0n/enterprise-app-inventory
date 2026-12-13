import { scimHandler, scimJson } from "@/lib/scim/http";
import { SCHEMA_ENTERPRISE, SCHEMA_GROUP, SCHEMA_USER } from "@/lib/scim/patch";

const attr = (name: string, extra: object = {}) => ({ name, type: "string", multiValued: false, required: false, mutability: "readWrite", returned: "default", ...extra });

export const GET = scimHandler(async () =>
  scimJson({
    schemas: ["urn:ietf:params:scim:api:messages:2.0:ListResponse"],
    totalResults: 3,
    Resources: [
      { id: SCHEMA_USER, name: "User", attributes: [attr("userName", { required: true, uniqueness: "server" }), attr("displayName"), attr("title"), { ...attr("active"), type: "boolean" }, attr("externalId"), { ...attr("name"), type: "complex", subAttributes: [attr("givenName"), attr("familyName")] }, { ...attr("emails"), type: "complex", multiValued: true, subAttributes: [attr("value"), attr("type"), { ...attr("primary"), type: "boolean" }] }] },
      { id: SCHEMA_ENTERPRISE, name: "EnterpriseUser", attributes: [attr("department")] },
      { id: SCHEMA_GROUP, name: "Group", attributes: [attr("displayName", { required: true }), { ...attr("members"), type: "complex", multiValued: true, subAttributes: [attr("value"), attr("display")] }] },
    ],
  }),
);
