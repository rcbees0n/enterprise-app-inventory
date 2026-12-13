import { Prisma } from "@prisma/client";

/** Make a Prisma row safe to pass to Client Components (Decimal -> string). */
export function plain<T extends Record<string, unknown>>(row: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Prisma.Decimal) out[k] = v.toString();
    else if (v === null || v instanceof Date || typeof v !== "object") out[k] = v;
  }
  return out;
}
