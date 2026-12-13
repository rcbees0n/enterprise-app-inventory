# Deployment guide

The app is built to run **entirely self-contained** in a rootless container inside Azure Government, AWS GovCloud (US) or an on-premises CUI enclave, signing users in with **Microsoft Entra ID in GCC High**. Apart from Entra ID itself, nothing in the app or its container ever contacts an external service.

## 1. What talks to what

| Direction | From → To | Port | Purpose |
| --- | --- | --- | --- |
| Inbound | Users' browsers → app (via your TLS reverse proxy / load balancer) | 443 | Web UI |
| Inbound | Entra provisioning → app `/api/scim/v2` | 443 | SCIM user/group provisioning (see §5 for enclaves Entra can't reach) |
| Outbound | app → `login.microsoftonline.us` | 443 | OIDC discovery, signing keys and token exchange at sign-in. **The only external host the app ever contacts.** |
| Internal | app → PostgreSQL | 5432 | Database (on an internal-only container network) |

Nothing else: no Microsoft Graph, no CDNs or web fonts, no telemetry (Next.js and Prisma telemetry are disabled in the image), no update checks, no external images. The browser's Content-Security-Policy only allows the app's own origin, plus the Entra sign-in page as a form target.

**How this was verified:** the full stack was run on Docker networks marked `internal` (no route to the internet) with every outbound socket and DNS lookup from the app logged. The whole UI was exercised in a browser (sign-in, create/edit/delete, security tab, import), along with SCIM provisioning. The only outbound attempt recorded was `login.microsoftonline.us:443` when "Sign in with Microsoft" was clicked.

**Firewall / NSG / security group egress rule:** allow the app TCP 443 to `login.microsoftonline.us` only. If egress goes through a proxy, see §3.

## 2. Getting the image into the enclave

Images are built on a connected build host (or one with internal mirrors) and then carried in. Nothing is pulled when the stack starts.

```bash
# On the build host
scripts/build-offline-bundle.sh 1.0.0
#   → dist/app-inventory-1.0.0-bundle.tar.gz  (app image + PostgreSQL image + compose file + docs + SHA256SUMS)

# Inside the enclave, after transfer and your scanning/approval process
tar xzf app-inventory-1.0.0-bundle.tar.gz && cd app-inventory-1.0.0
sha256sum -c SHA256SUMS
docker load -i images.tar.gz          # or: podman load -i images.tar.gz
cp .env.example .env                  # fill it in (§4)
docker compose up -d                  # or: podman compose up -d
```

### Hardened / approved base images

Both images are parameters, so you can use Iron Bank or your organization's approved images and an internal npm mirror:

```bash
NODE_IMAGE=registry1.dso.mil/ironbank/opensource/nodejs/nodejs22:<tag> \
POSTGRES_IMAGE=registry1.dso.mil/ironbank/opensource/postgres/postgresql:<tag> \
NPM_REGISTRY=https://artifactory.agency.example/api/npm/npm-remote/ \
scripts/build-offline-bundle.sh 1.0.0
```

Prisma's database engines are compiled for Debian and RHEL/UBI bases and bundled into the image. If you change `POSTGRES_IMAGE`, set `POSTGRES_UID`/`POSTGRES_GID` in `.env` to the UID that image runs PostgreSQL as (Iron Bank and UBI images typically use 26). The log line `Prisma failed to detect the libssl/openssl version` on slim images is harmless: the bundled engines don't link against OpenSSL.

### Container hardening (already in `docker-compose.yml`)

- App runs as UID 10001, PostgreSQL as its unprivileged UID. Neither needs root, so both work under **rootless Docker** and **rootless Podman**.
- Read-only root filesystems. The only writable paths are tmpfs mounts and the database volume.
- `cap_drop: [ALL]` and `no-new-privileges`.
- No privileged ports: the app listens on 3000, bound to `127.0.0.1` by default for a reverse proxy in front (`APP_BIND` to change).
- PostgreSQL sits on an `internal` network with no route out of the host and is never published.
- Migrations run automatically at startup with the bundled Prisma CLI (`SKIP_MIGRATIONS=true` to disable).

For Kubernetes / OpenShift, carry the same settings over: `runAsNonRoot: true`, `runAsUser: 10001`, `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]`, emptyDir volumes at `/tmp` and `/app/.next/cache`.

## 3. Platform options

| Environment | App | Database | Notes |
| --- | --- | --- | --- |
| **On-prem CUI enclave** | Rootless Docker/Podman host using the bundled `docker-compose.yml` | Bundled PostgreSQL container (back up the `pgdata` volume) | TLS terminated at your reverse proxy (nginx, F5, etc.). |
| **Azure Government** | Container on a VM, AKS, or Azure Container Apps (load the image into Azure Container Registry in Azure Government) | Bundled container, or Azure Database for PostgreSQL Flexible Server in Azure Government (set `DATABASE_URL` with `sslmode=require`) | Use private endpoints; restrict egress with NSG / Azure Firewall to `login.microsoftonline.us`. |
| **AWS GovCloud (US)** | EC2 with rootless Docker, ECS or EKS (image in ECR in GovCloud) | Bundled container, or Amazon RDS for PostgreSQL in GovCloud | Restrict egress with security groups / AWS Network Firewall to `login.microsoftonline.us`. |

**Egress through a proxy:** set `NODE_USE_ENV_PROXY=1` with `HTTPS_PROXY` and `NO_PROXY=localhost,127.0.0.1,db` in `.env`.
**TLS inspection / internal CA:** mount the CA bundle read-only and set `NODE_EXTRA_CA_CERTS=/certs/ca.pem`.

TLS is required in production. Set `AUTH_URL` to the public `https://` address.

## 4. Configuration (`.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | Yes (bundled DB) | Long random value |
| `DATABASE_URL` | External DB only | Overrides the bundled database |
| `AUTH_SECRET` | Yes | `openssl rand -base64 32` |
| `AUTH_URL` | Yes | e.g. `https://appinventory.agency.example` |
| `AUTH_MICROSOFT_ENTRA_ID_ID` | Yes | Application (client) ID |
| `AUTH_MICROSOFT_ENTRA_ID_SECRET` | Yes | Client secret |
| `ENTRA_TENANT_ID` | Yes | Directory (tenant) ID |
| `ENTRA_CLOUD` | Default `usgov` | `usgov` = GCC High / DoD (`login.microsoftonline.us`); `public` = commercial / GCC |
| `SCIM_BEARER_TOKEN` | For SCIM | 32+ random characters (`npm run scim:token` or `openssl rand -base64 32`) |
| `REQUIRE_SCIM_PROVISIONING` | Recommended | `true` = only provisioned, active users can sign in |
| `ROLE_GROUP_*` | Optional | Group-to-role mapping (if not using App Roles) |
| `NODE_USE_ENV_PROXY`, `HTTPS_PROXY`, `NO_PROXY`, `NODE_EXTRA_CA_CERTS` | Optional | Egress proxy / internal CA |
| `AUTH_DEV_LOGIN` | **Must be unset/false** | Local testing only |

Keep `.env` out of source control. Store secrets in your enclave's secret store where available.

## 5. Entra ID (GCC High) setup

Use the **Microsoft Entra admin center for US Government** (`https://entra.microsoft.us`) or the Azure Government portal (`https://portal.azure.us`).

### 5a. One enterprise application for sign-in and provisioning

Automatic provisioning is only available on applications created from **Enterprise applications** (non-gallery), not on ones created directly under App registrations ([Microsoft known issues](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/known-issues)). That page also confirms the non-gallery/custom application is available for provisioning in the US Government clouds.

1. **Enterprise applications → New application → Create your own application** → *Integrate any other application you don't find in the gallery (Non-gallery)*. Name it *Application Inventory*.
2. **Properties → Assignment required? = Yes.**

### 5b. Sign-in (OIDC)

In **App registrations → All applications → Application Inventory**:

1. **Authentication → Add a platform → Web**. Redirect URI: `https://<your-host>/api/auth/callback/microsoft-entra-id`
2. **Certificates & secrets → New client secret** → `AUTH_MICROSOFT_ENTRA_ID_SECRET`. Track its expiry. (Azure Government limits provisioning credentials to 1 KB in total, so keep the SCIM token reasonably short: 32 to 64 characters.)
3. **Overview**: Application (client) ID → `AUTH_MICROSOFT_ENTRA_ID_ID`; Directory (tenant) ID → `ENTRA_TENANT_ID`. Keep `ENTRA_CLOUD=usgov`.
4. **Token configuration → Add optional claim → ID token →** `email`, `preferred_username`.
5. **API permissions:** the app needs none beyond sign-in (`openid`, `profile`, `email`). It never calls Microsoft Graph.

### 5c. Roles

Create App Roles (**App registration → App roles**): `Inventory.Admin`, `Inventory.Editor`, `Inventory.Security`, `Inventory.Viewer`. Then assign Entra groups to them under **Enterprise applications → Application Inventory → Users and groups**. The roles arrive in the ID token's `roles` claim. Alternatively, map SCIM-provisioned groups with the `ROLE_GROUP_*` variables.

| Role | Access |
| --- | --- |
| Viewer | Read everything except the Security tab |
| Editor | Viewer + edit applications, contacts, contracts, installation |
| Security | Read everything; view and edit the Security tab |
| Administrator | Everything, including import, data management, users, audit log |

### 5d. SCIM provisioning

The Entra provisioning service has to reach the app's SCIM endpoint over HTTPS. Pick the option that fits the network:

**Option A: the app's SCIM endpoint is reachable from Entra** (typical for Azure Government / GovCloud deployments behind an application gateway or WAF). Expose only the `/api/scim/v2/*` path to the Entra provisioning service, keeping the UI internal if you prefer.

1. **Enterprise applications → Application Inventory → Provisioning → Automatic**
2. Tenant URL `https://<your-host>/api/scim/v2`, Secret Token = `SCIM_BEARER_TOKEN` → **Test Connection**
3. Keep the default user and group mappings. Scope: *Sync only assigned users and groups*. Turn provisioning **On**.

**Option B: fully enclosed on-prem enclave, no inbound path from Entra.** Use the **Microsoft Entra provisioning agent** for on-premises applications, installed on a Windows server inside the enclave. It makes only outbound connections to Entra and forwards provisioning requests to the app's SCIM endpoint on the internal network ([architecture](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/on-premises-application-provisioning-architecture)). Confirm with your Microsoft account team that the on-premises SCIM provisioning agent is enabled for your GCC High tenant before relying on it. In this design the agent host, not the app, needs outbound access to Entra.

**Option C: no SCIM.** Leave `REQUIRE_SCIM_PROVISIONING=false`. Users are created on first sign-in, and access is controlled entirely by Entra assignment (Assignment required = Yes) and App Roles. Removing someone's assignment in Entra stops them signing in again. Their current session lasts up to 8 hours.

Once provisioning works, set `REQUIRE_SCIM_PROVISIONING=true`. Disabling or unassigning a user in Entra then blocks them on their very next request.

## 6. Load your data

Sign in as an Administrator → **Administration → Data management** (remove sample data) → **Import & export** (upload your tracker, review the preview, import).

## 7. Go-live checklist

- [ ] Images built from approved bases, scanned, and transferred with checksums verified
- [ ] `AUTH_DEV_LOGIN` unset (no yellow banner on screen)
- [ ] HTTPS only; `AUTH_URL` uses `https://`
- [ ] Egress limited to `login.microsoftonline.us:443` (or the proxy)
- [ ] Database not exposed; `pgdata` volume backed up / RDS or Flexible Server backups on
- [ ] Enterprise app **Assignment required = Yes**; roles assigned; Security role limited to InfoSec
- [ ] SCIM option chosen (§5d); `REQUIRE_SCIM_PROVISIONING=true` if provisioning is on
- [ ] Client secret and SCIM token expiry/rotation owner recorded
- [ ] Health probe on `/api/health`

## 8. Upgrades

Build a new bundle, transfer it, `docker load`, update `APP_IMAGE` in `.env` if versioned, then `docker compose up -d`. Migrations run automatically. Back up the database first.
