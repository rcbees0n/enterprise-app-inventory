const truthy = (v: string | undefined) => ["1", "true", "yes", "on"].includes((v ?? "").toLowerCase());

/**
 * Entra ID authority hosts by cloud. GCC High and DoD tenants sign in at
 * login.microsoftonline.us; commercial and GCC (moderate) at login.microsoftonline.com.
 */
export const ENTRA_AUTHORITY_HOSTS = {
  usgov: "login.microsoftonline.us",
  public: "login.microsoftonline.com",
} as const;

/** Issuer URL: explicit AUTH_MICROSOFT_ENTRA_ID_ISSUER, or built from ENTRA_TENANT_ID + ENTRA_CLOUD (default usgov). */
export function entraIssuer(env: Record<string, string | undefined> = process.env): string | null {
  if (env.AUTH_MICROSOFT_ENTRA_ID_ISSUER) return env.AUTH_MICROSOFT_ENTRA_ID_ISSUER.replace(/\/+$/, "");
  if (!env.ENTRA_TENANT_ID) return null;
  const cloud = (env.ENTRA_CLOUD ?? "usgov").toLowerCase() as keyof typeof ENTRA_AUTHORITY_HOSTS;
  const host = ENTRA_AUTHORITY_HOSTS[cloud];
  if (!host) throw new Error(`ENTRA_CLOUD must be one of: ${Object.keys(ENTRA_AUTHORITY_HOSTS).join(", ")}`);
  return `https://${host}/${env.ENTRA_TENANT_ID}/v2.0`;
}

export const entraConfigured = () =>
  Boolean(process.env.AUTH_MICROSOFT_ENTRA_ID_ID && process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET && entraIssuer());

/** Local/demo login that lets you pick a role. Never enable in production. */
export const devLoginEnabled = () => truthy(process.env.AUTH_DEV_LOGIN);

/** When true, only users that Entra has provisioned via SCIM (and are active) may sign in. */
export const requireScimProvisioning = () => truthy(process.env.REQUIRE_SCIM_PROVISIONING);

export const scimEnabled = () => Boolean(process.env.SCIM_BEARER_TOKEN);

export const appName = () => process.env.NEXT_PUBLIC_APP_NAME || "Application Inventory";
