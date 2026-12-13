const truthy = (v: string | undefined) => ["1", "true", "yes", "on"].includes((v ?? "").toLowerCase());

export const entraConfigured = () =>
  Boolean(process.env.AUTH_MICROSOFT_ENTRA_ID_ID && process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET);

/** Local/demo login that lets you pick a role. Never enable in production. */
export const devLoginEnabled = () => truthy(process.env.AUTH_DEV_LOGIN);

/** When true, only users that Entra has provisioned via SCIM (and are active) may sign in. */
export const requireScimProvisioning = () => truthy(process.env.REQUIRE_SCIM_PROVISIONING);

export const scimEnabled = () => Boolean(process.env.SCIM_BEARER_TOKEN);

export const appName = () => process.env.NEXT_PUBLIC_APP_NAME || "Application Inventory";
