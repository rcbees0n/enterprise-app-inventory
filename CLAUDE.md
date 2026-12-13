@AGENTS.md

# Project notes
- Every editable record is defined once in `src/lib/entities.ts`; forms, validation, detail views and audit diffs come from it.
- Security data (SecurityProfile, PortRule, SecretReference) must only be loaded or mutated when `perms.canViewSecurity` / `canEditSecurity` is true. Never store secret values, only vault links.
- Run `npx next typegen` before `npm run typecheck` on a fresh checkout.
