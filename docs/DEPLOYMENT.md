# Deployment guide

This guide takes the app from the repository to a production deployment with Microsoft Entra ID single sign-on and SCIM provisioning.

## 1. Hosting

The app is a single Node.js container plus a PostgreSQL database. Any of these work:

| Option | Notes |
| --- | --- |
| **Azure App Service (Linux, container)** + **Azure Database for PostgreSQL Flexible Server** | Natural fit for an Entra ID shop. Use private endpoints / VNet integration so the database is not public. |
| **Azure Container Apps** + PostgreSQL Flexible Server | Same, with scale-to-zero. |
| **On-premises Docker host / Kubernetes** + PostgreSQL | Use `docker-compose.yml` as a starting point; put it behind your reverse proxy / load balancer with TLS. |

Build the image from the repository root:

```bash
docker build -t app-inventory:1.0.0 .
```

The container runs `prisma migrate deploy` on start, so schema changes are applied automatically. It listens on port 3000 and exposes `/api/health` for health probes.

**TLS is required in production.** Terminate HTTPS at App Service, Front Door, Application Gateway or your load balancer.

## 2. Configuration

All settings are environment variables (see `.env.example`):

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. Add `?sslmode=require` for Azure. |
| `AUTH_SECRET` | Yes | Random 32+ byte secret (`openssl rand -base64 32`). Store in Key Vault / App Service settings. |
| `AUTH_URL` | Yes | Public URL, e.g. `https://appinventory.corp.example.com` |
| `AUTH_MICROSOFT_ENTRA_ID_ID` | Yes | Application (client) ID |
| `AUTH_MICROSOFT_ENTRA_ID_SECRET` | Yes | Client secret (or reference from Key Vault) |
| `AUTH_MICROSOFT_ENTRA_ID_ISSUER` | Yes | `https://login.microsoftonline.com/<tenant-id>/v2.0` |
| `SCIM_BEARER_TOKEN` | For SCIM | 32+ character random token (`npm run scim:token`) |
| `REQUIRE_SCIM_PROVISIONING` | Recommended | `true` = only users Entra has provisioned (and not disabled) can sign in |
| `ROLE_GROUP_ADMIN` / `_EDITOR` / `_SECURITY` / `_VIEWER` | Optional | Entra group display names mapped to roles (if you use groups rather than App Roles) |
| `NEXT_PUBLIC_APP_NAME` | Optional | Name in the header and browser tab |
| `TZ` | Optional | Time zone for audit timestamps, e.g. `America/Chicago` |
| `AUTH_DEV_LOGIN` | **Must be unset/false** | Local testing only |

## 3. Microsoft Entra ID: one enterprise application for SSO and SCIM

Entra only offers automatic provisioning on applications created from the **Enterprise applications** blade, not ones created directly under App registrations ([Microsoft known issues](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/known-issues)). So create it there, then configure OIDC on the linked app registration.

### 3a. Create the application

1. Entra admin center → **Enterprise applications → New application → Create your own application**.
2. Name: *Application Inventory*. Choose **Integrate any other application you don't find in the gallery (Non-gallery)** → Create.
3. Under **Properties**, set **Assignment required?** = **Yes** (only assigned users/groups can sign in).

### 3b. Configure sign-in (OIDC)

Open **App registrations → All applications → Application Inventory** (the registration created with the enterprise app):

1. **Authentication → Add a platform → Web.** Redirect URI:
   `https://<your-host>/api/auth/callback/microsoft-entra-id`
   Front-channel logout URL (optional): `https://<your-host>/api/auth/signout`
2. **Certificates & secrets → New client secret.** Copy the value into `AUTH_MICROSOFT_ENTRA_ID_SECRET`. Note the expiry and set a reminder (you can track it in the app's own Security tab).
3. **Overview:** copy the **Application (client) ID** → `AUTH_MICROSOFT_ENTRA_ID_ID` and **Directory (tenant) ID** → issuer `https://login.microsoftonline.com/<tenant-id>/v2.0`.
4. **Token configuration → Add optional claim → ID → `email`, `preferred_username`.**

### 3c. Define roles (App Roles, recommended)

App registration → **App roles → Create app role** four times (Allowed member types: *Users/Groups*):

| Display name | Value |
| --- | --- |
| Inventory Administrator | `Inventory.Admin` |
| Inventory Editor | `Inventory.Editor` |
| Inventory Security | `Inventory.Security` |
| Inventory Viewer | `Inventory.Viewer` |

Then **Enterprise applications → Application Inventory → Users and groups → Add user/group**, and assign Entra groups to these roles, for example:

| Entra group | App role |
| --- | --- |
| `SG-AppInventory-Admins` | Inventory Administrator |
| `SG-AppInventory-Editors` | Inventory Editor |
| `SG-InfoSec` | Inventory Security |
| `SG-EnterpriseServices` | Inventory Viewer |

Assigning *groups* to app roles requires Entra ID P1 or higher. Roles arrive in the `roles` claim at sign-in. A user in several groups gets the combined permissions.

*Alternative:* skip App Roles and set `ROLE_GROUP_*` to the display names of groups that Entra provisions via SCIM (step 4). Roles are then read from the app's database on every request.

## 4. SCIM provisioning

1. Generate a token: `npm run scim:token`, set it as `SCIM_BEARER_TOKEN` and restart the app.
2. **Enterprise applications → Application Inventory → Provisioning → Get started**, Provisioning Mode: **Automatic**.
3. Admin Credentials:
   - **Tenant URL:** `https://<your-host>/api/scim/v2`
   - **Secret Token:** the token from step 1
   - **Test Connection** should succeed.
4. **Mappings:** keep *Provision Microsoft Entra ID Users* and *Provision Microsoft Entra ID Groups* enabled. The default attribute mappings work; the app uses `userName`, `active`, `displayName`, `name.givenName`, `name.familyName`, `emails[type eq "work"].value`, `title`, `externalId` and enterprise `department`.
5. **Settings → Scope:** *Sync only assigned users and groups*.
6. Turn **Provisioning Status = On** and save.

Once users appear under **Administration → Users & roles**, set `REQUIRE_SCIM_PROVISIONING=true` so that disabling or unassigning someone in Entra immediately blocks their access (roles and status are re-checked on every request).

What happens when:

| Entra event | Effect in the app |
| --- | --- |
| User assigned | User created (provisioned) |
| User disabled / unassigned | `active = false`, sign-in blocked, current session stops working |
| User deleted | User removed |
| Group membership changes | Group membership updated (affects `ROLE_GROUP_*` mappings) |

All SCIM events are written to the audit log.

## 5. Load your data

1. Sign in as an Administrator.
2. **Administration → Data management:** remove sample data if it was loaded.
3. **Administration → Import & export:** upload your software / warranty tracker, review the preview, import.
4. Complete installation and security details per application.

## 6. Go-live checklist

- [ ] `AUTH_DEV_LOGIN` unset or `false` (the yellow banner must not appear)
- [ ] HTTPS only, `AUTH_URL` uses `https://`
- [ ] `AUTH_SECRET`, client secret and SCIM token stored in Key Vault / secret store, not in source control
- [ ] Database not publicly reachable; backups / point-in-time restore enabled
- [ ] Enterprise app has **Assignment required = Yes**
- [ ] Roles assigned to the right groups; Security role limited to InfoSec
- [ ] SCIM provisioning on and `REQUIRE_SCIM_PROVISIONING=true`
- [ ] Health probe on `/api/health`
- [ ] Client secret expiry tracked and rotation owner named

## 7. Upgrades

Pull the new version, rebuild the image and redeploy. Migrations run automatically at container start. Take a database backup first.
