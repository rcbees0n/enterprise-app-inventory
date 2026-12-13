# Enterprise Application Inventory

A secure, self-contained, tabbed web app for the Enterprise Services unit to track every commercial, SaaS, bespoke and proprietary application: who owns it, what it costs and when it renews, where and how it is installed, and its security posture.

![Stack](https://img.shields.io/badge/Next.js-16-black) ![DB](https://img.shields.io/badge/PostgreSQL-14%2B-336791) ![Auth](https://img.shields.io/badge/SSO-Microsoft%20Entra%20ID-0078d4) ![SCIM](https://img.shields.io/badge/SCIM-2.0-555)

## Built for government and CUI environments

- **Self-contained:** runs from a rootless container plus PostgreSQL with no internet access. The only external host it ever contacts is the Entra ID sign-in authority (`login.microsoftonline.us` for GCC High). No CDNs, web fonts, telemetry or Microsoft Graph calls.
- **Rootless and hardened:** non-root UID, read-only filesystem, all capabilities dropped, database on an internal-only network.
- **Air-gap delivery:** `scripts/build-offline-bundle.sh` packages the images for `docker load` / `podman load` inside the enclave. Base images and npm registry can point at Iron Bank or internal mirrors.
- Runs in Azure Government, AWS GovCloud (US) or an on-prem CUI enclave. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## What it does

| Area | Details |
| --- | --- |
| **Applications list** | Search and filter by status, type and criticality. Dashboard cards for application count, renewals due in 90 days, annual spend and data gaps (no owner, no contract). |
| **Overview tab** | Business owner, technical and support POCs, next renewal, annual cost, footprint and risk rating at a glance. |
| **Contacts tab** | Business owner, technical POC and support POC slots (flagged red when missing), plus executive sponsor and vendor contacts. |
| **Contract & licensing tab** | Contract/PO numbers, license type and metric, owned vs. in-use licenses (with utilization bar), start/end/renewal dates, auto-renew, cancellation notice deadline, annual cost and TCV, cost center, support level, maintenance and warranty end dates, link to the contract document. |
| **Installation tab** | Servers (environment, OS, IP, sizing, location), components (databases, middleware, runtimes, with end-of-support flags) and integrations/APIs (direction, protocol, auth method, frequency). |
| **Security tab** 🔒 | Restricted to the Security and Administrator roles. Authentication method, SSO/MFA/PAM/encryption posture, risk rating, compliance scope, pen-test/scan/access-review dates, open ports and firewall rules, and **vault references** (links to SSH keys, service accounts, certificates and API keys in CyberArk, Azure Key Vault, etc.) with rotation and expiry alerts. The app refuses to store anything that looks like a private key. |
| **Activity tab** | Field-level change history for the application. |
| **Renewals** | Calendar of contracts due in 30/90/180/365 days, with notice deadlines. |
| **Administration** | Spreadsheet import (with preview and automatic column matching), Excel export, import template, load/remove sample data, users and roles, full audit log. |
| **Identity** | Microsoft Entra ID single sign-on (OIDC; GCC High by default, commercial optional), roles from Entra App Roles or Entra groups, and a SCIM 2.0 endpoint so Entra provisions and deprovisions users and groups automatically. |

## Roles

| Role | Can do |
| --- | --- |
| Viewer | Read everything except the Security tab |
| Editor | Viewer + create and edit applications, contacts, contracts and installation details |
| Security | Read everything; view and edit the Security tab |
| Administrator | Everything, including import, data management, users, audit log and deleting applications |

## Quick start (local)

Requirements: Node.js 20.9+ and PostgreSQL 14+ (or Docker).

```bash
cp .env.example .env
# set DATABASE_URL, AUTH_SECRET (openssl rand -base64 32), and AUTH_DEV_LOGIN=true for local testing
npm ci
npx prisma migrate deploy
npm run db:seed          # optional: load 11 realistic sample applications
npm run dev              # http://localhost:3000
```

With `AUTH_DEV_LOGIN=true` the sign-in page lets you pick a role, so you can try every permission level without Entra ID. **Never enable it in production.**

### With Docker / Podman

```bash
cp .env.example .env     # set POSTGRES_PASSWORD and AUTH_SECRET at minimum
docker compose build && docker compose up -d
```

Then sign in and use **Administration → Data management → Load sample data**.

## Replacing sample data with your real data

1. **Administration → Data management → Remove sample applications.** Sample rows are flagged, so this never touches anything you entered or imported.
2. **Administration → Import & export.** Upload your existing tracker (.xlsx or .csv). Column names are matched automatically (for example *Software*, *Manufacturer*, *Owner*, *License Count*, *PO #*, *Expiration Date*, *Annual Cost*, *Warranty Expiration*). You see a preview with warnings before anything is saved. Unrecognized columns are kept in the application's notes.
3. Re-importing an updated sheet updates existing applications (matched by name + vendor) and never overwrites a value with a blank.
4. Fill in installation and security details per application.

Command-line alternative: `npm run import -- path/to/tracker.xlsx [--dry-run]`.
`samples/example-messy-tracker.xlsx` shows the kind of spreadsheet the importer handles.

## Production deployment

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** for hosting options, the Entra ID app registration, App Roles, SCIM provisioning setup and a go-live checklist.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm test` | Unit tests (roles, validation, import parsing, SCIM) |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run build` | Production build (standalone output) |
| `npm run db:migrate:dev` | Create a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` / `npm run db:clear-sample` | Load / remove sample data |
| `npm run scim:token` | Generate a SCIM bearer token |

### Project layout

```
prisma/schema.prisma        Data model (applications, contacts, contracts, servers, components,
                            integrations, security profile, ports, vault references, users, groups, audit log)
src/lib/entities.ts         Field definitions that drive every form, validation rule and detail view
src/lib/roles.ts            Roles and permissions
src/auth.ts                 Entra ID sign-in (Auth.js)
src/lib/scim/               SCIM 2.0 logic; endpoints in src/app/api/scim/v2/
src/lib/import/             Spreadsheet column matching, parsing, import and export
src/app/(app)/              Pages (list, application tabs, renewals, admin)
```

To add a field: add it to `prisma/schema.prisma`, run `npm run db:migrate:dev`, then add one line to the matching entity in `src/lib/entities.ts`. The form, validation, detail view and audit log pick it up automatically.

## Moving to Bitbucket

The repository is self-contained. To move it:

```bash
git remote add bitbucket git@bitbucket.org:<workspace>/<repo>.git
git push bitbucket --all && git push bitbucket --tags
```

`bitbucket-pipelines.yml` runs type-check, lint, tests and a production build on every push.
