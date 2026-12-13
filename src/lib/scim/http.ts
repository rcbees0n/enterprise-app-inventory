import { timingSafeEqual } from "node:crypto";
import { ScimError } from "./patch";

const CT = "application/scim+json";
export const SCHEMA_ERROR = "urn:ietf:params:scim:api:messages:2.0:Error";
export const SCHEMA_LIST = "urn:ietf:params:scim:api:messages:2.0:ListResponse";

export function scimJson(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": CT } });
}

export function scimError(status: number, detail: string, scimType?: string) {
  return scimJson({ schemas: [SCHEMA_ERROR], status: String(status), detail, ...(scimType && { scimType }) }, status);
}

export function authorized(req: Request): boolean {
  const expected = process.env.SCIM_BEARER_TOKEN;
  if (!expected || expected.length < 32) return false;
  const header = req.headers.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "");
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function baseUrl(req: Request) {
  const u = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") ?? u.host;
  return `${proto}://${host}/api/scim/v2`;
}

/** Wrap a handler with bearer-token auth and SCIM error formatting. */
export function scimHandler<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    if (!process.env.SCIM_BEARER_TOKEN) return scimError(404, "SCIM provisioning is not enabled");
    if (!authorized(req)) return scimError(401, "Invalid or missing bearer token");
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ScimError) return scimError(e.status, e.message, e.scimType);
      if (e instanceof SyntaxError) return scimError(400, "Invalid JSON", "invalidSyntax");
      console.error("SCIM error", e);
      return scimError(500, "Internal error");
    }
  };
}

export function paging(req: Request) {
  const sp = new URL(req.url).searchParams;
  const startIndex = Math.max(1, Number(sp.get("startIndex")) || 1);
  const count = Math.min(200, Math.max(0, sp.get("count") === null ? 100 : Number(sp.get("count")) || 0));
  return { startIndex, count, filter: sp.get("filter"), excluded: (sp.get("excludedAttributes") ?? "").toLowerCase().split(",") };
}
