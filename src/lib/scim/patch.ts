/**
 * Pure SCIM 2.0 PATCH helpers (RFC 7644 §3.5.2), tolerant of the way
 * Microsoft Entra ID formats operations (capitalized ops, string booleans,
 * enterprise-extension paths, value-only operations).
 */
export const SCHEMA_USER = "urn:ietf:params:scim:schemas:core:2.0:User";
export const SCHEMA_ENTERPRISE = "urn:ietf:params:scim:schemas:extension:enterprise:2.0:User";
export const SCHEMA_GROUP = "urn:ietf:params:scim:schemas:core:2.0:Group";

export interface UserState {
  userName: string;
  externalId: string | null;
  active: boolean;
  displayName: string | null;
  givenName: string | null;
  familyName: string | null;
  email: string | null;
  jobTitle: string | null;
  department: string | null;
}

export interface PatchOp {
  op: string;
  path?: string;
  value?: unknown;
}

export class ScimError extends Error {
  constructor(public status: number, message: string, public scimType?: string) {
    super(message);
  }
}

const toBool = (v: unknown) => (typeof v === "string" ? v.toLowerCase() === "true" : Boolean(v));
const toStr = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));

function primaryEmail(emails: unknown): string | null {
  if (!Array.isArray(emails) || emails.length === 0) return null;
  const e = (emails.find((x) => x?.primary === true || x?.primary === "true") ?? emails.find((x) => x?.type === "work") ?? emails[0]) as { value?: string };
  return toStr(e?.value);
}

/** Map a full SCIM User resource (POST/PUT body) to our state. */
export function userFromResource(body: Record<string, unknown>): UserState {
  const name = (body.name ?? {}) as Record<string, unknown>;
  const ent = (body[SCHEMA_ENTERPRISE] ?? {}) as Record<string, unknown>;
  const userName = toStr(body.userName);
  if (!userName) throw new ScimError(400, "userName is required", "invalidValue");
  return {
    userName: userName.toLowerCase(),
    externalId: toStr(body.externalId),
    active: body.active === undefined ? true : toBool(body.active),
    displayName: toStr(body.displayName) ?? ([name.givenName, name.familyName].filter(Boolean).join(" ") || null),
    givenName: toStr(name.givenName),
    familyName: toStr(name.familyName),
    email: primaryEmail(body.emails) ?? (userName.includes("@") ? userName.toLowerCase() : null),
    jobTitle: toStr(body.title),
    department: toStr(ent.department),
  };
}

function setUserAttr(state: UserState, rawPath: string, value: unknown, remove: boolean) {
  let path = rawPath.trim();
  const lower = path.toLowerCase();
  const entPrefix = SCHEMA_ENTERPRISE.toLowerCase() + ":";
  const userPrefix = SCHEMA_USER.toLowerCase() + ":";
  if (lower.startsWith(entPrefix)) path = "enterprise." + path.slice(entPrefix.length);
  else if (lower.startsWith(userPrefix)) path = path.slice(userPrefix.length);
  const p = path.toLowerCase();
  const v = remove ? null : value;

  if (p === "username") { if (!toStr(v)) throw new ScimError(400, "userName cannot be empty", "invalidValue"); state.userName = String(v).toLowerCase(); }
  else if (p === "externalid") state.externalId = toStr(v);
  else if (p === "active") state.active = remove ? false : toBool(v);
  else if (p === "displayname") state.displayName = toStr(v);
  else if (p === "name.givenname") state.givenName = toStr(v);
  else if (p === "name.familyname") state.familyName = toStr(v);
  else if (p === "name") { const n = (v ?? {}) as Record<string, unknown>; state.givenName = toStr(n.givenName); state.familyName = toStr(n.familyName); }
  else if (p === "title") state.jobTitle = toStr(v);
  else if (p === "enterprise.department") state.department = toStr(v);
  else if (p.startsWith("emails")) state.email = Array.isArray(v) ? primaryEmail(v) : toStr(v);
  // Unsupported attributes (phone numbers, addresses, manager…) are accepted and ignored.
}

export function applyUserPatch(current: UserState, ops: PatchOp[]): UserState {
  const state = { ...current };
  for (const o of ops) {
    const op = String(o.op ?? "").toLowerCase();
    if (!["add", "replace", "remove"].includes(op)) throw new ScimError(400, `Unsupported op ${o.op}`, "invalidSyntax");
    if (o.path) {
      setUserAttr(state, o.path, o.value, op === "remove");
    } else if (o.value && typeof o.value === "object") {
      for (const [k, v] of Object.entries(o.value as Record<string, unknown>)) {
        if (k === SCHEMA_ENTERPRISE && v && typeof v === "object") {
          for (const [ek, ev] of Object.entries(v as Record<string, unknown>)) setUserAttr(state, `enterprise.${ek}`, ev, false);
        } else setUserAttr(state, k, v, false);
      }
    } else throw new ScimError(400, "Operation needs a path or an object value", "invalidSyntax");
  }
  return state;
}

export interface GroupChange {
  displayName?: string;
  externalId?: string | null;
  add: string[];
  remove: string[];
  replaceMembers?: string[];
}

const memberIds = (v: unknown): string[] =>
  (Array.isArray(v) ? v : v ? [v] : []).map((m) => (typeof m === "object" && m ? String((m as { value?: unknown }).value ?? "") : String(m))).filter(Boolean);

export function parseGroupPatch(ops: PatchOp[]): GroupChange {
  const change: GroupChange = { add: [], remove: [] };
  for (const o of ops) {
    const op = String(o.op ?? "").toLowerCase();
    const path = (o.path ?? "").trim();
    const filtered = path.match(/^members\[\s*value\s+eq\s+"([^"]+)"\s*\]$/i);
    if (filtered) {
      if (op === "remove") change.remove.push(filtered[1]);
      else change.add.push(filtered[1]);
    } else if (path.toLowerCase() === "members") {
      if (op === "add") change.add.push(...memberIds(o.value));
      else if (op === "remove") change.remove.push(...(o.value ? memberIds(o.value) : ["*"]));
      else if (op === "replace") change.replaceMembers = memberIds(o.value);
    } else if (path.toLowerCase() === "displayname") {
      change.displayName = String(o.value ?? "");
    } else if (path.toLowerCase() === "externalid") {
      change.externalId = toStr(o.value);
    } else if (!path && o.value && typeof o.value === "object") {
      const v = o.value as Record<string, unknown>;
      if (v.displayName) change.displayName = String(v.displayName);
      if ("externalId" in v) change.externalId = toStr(v.externalId);
      if (v.members) {
        if (op === "replace") change.replaceMembers = memberIds(v.members);
        else if (op === "remove") change.remove.push(...memberIds(v.members));
        else change.add.push(...memberIds(v.members));
      }
    } else if (!["add", "replace", "remove"].includes(op)) {
      throw new ScimError(400, `Unsupported op ${o.op}`, "invalidSyntax");
    }
  }
  return change;
}

export interface Filter {
  attr: string;
  value: string;
}

/** Parse `attr eq "value"` filters joined by `and` (all Entra ID sends). */
export function parseFilter(filter: string | null): Filter[] {
  if (!filter) return [];
  return filter.split(/\s+and\s+/i).map((part) => {
    const m = part.trim().match(/^([\w.:]+)\s+eq\s+"((?:[^"\\]|\\.)*)"$/i);
    if (!m) throw new ScimError(400, `Unsupported filter: ${part}`, "invalidFilter");
    return { attr: m[1].toLowerCase(), value: m[2].replace(/\\"/g, '"') };
  });
}
