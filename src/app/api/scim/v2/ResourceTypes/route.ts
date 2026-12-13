import { scimHandler, scimJson } from "@/lib/scim/http";
import { SCHEMA_ENTERPRISE, SCHEMA_GROUP, SCHEMA_USER } from "@/lib/scim/patch";

export const GET = scimHandler(async () =>
  scimJson({
    schemas: ["urn:ietf:params:scim:api:messages:2.0:ListResponse"],
    totalResults: 2,
    Resources: [
      { schemas: ["urn:ietf:params:scim:schemas:core:2.0:ResourceType"], id: "User", name: "User", endpoint: "/Users", schema: SCHEMA_USER, schemaExtensions: [{ schema: SCHEMA_ENTERPRISE, required: false }] },
      { schemas: ["urn:ietf:params:scim:schemas:core:2.0:ResourceType"], id: "Group", name: "Group", endpoint: "/Groups", schema: SCHEMA_GROUP },
    ],
  }),
);
