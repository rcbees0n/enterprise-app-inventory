import { NextResponse } from "next/server";
import { entraIssuer } from "@/lib/config";

/**
 * Content-Security-Policy, built at runtime so the Entra authority (GCC High
 * or commercial) comes from the container's environment. The page may load
 * nothing from anywhere but this app; the only external origin allowed is the
 * Entra sign-in page that the login form redirects to.
 */
export function proxy() {
  let authority = "";
  try {
    const issuer = entraIssuer();
    if (issuer) authority = " " + new URL(issuer).origin;
  } catch {
    /* misconfiguration is reported on the sign-in page */
  }
  const csp = [
    "default-src 'self'",
    // Next.js inlines small bootstrap scripts; no external script origins are allowed.
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    `form-action 'self'${authority}`,
  ].join("; ");
  const res = NextResponse.next();
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|favicon.ico|api/scim|api/health).*)"],
};
