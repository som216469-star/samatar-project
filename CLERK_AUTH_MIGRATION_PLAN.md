# Clerk Authentication Migration Plan

**Repository:** `som216469-star/samatar-project`  
**Target branch:** `main`  
**Preparation branch:** `feat/clerk-auth-poc-phase-1`  
**Audit baseline:** `fec1d446d436dec0d02d3ac2bc6cdcf5111753dd` (2026-12-12)  
**Status:** Phase 2 — web proof-of-concept implementation in progress; legacy authentication remains the production path.

## Decision

Adopt **Clerk as Quantora's identity and session provider**, while keeping **Supabase as the application database and source of truth for school membership, tenant identity, roles, permissions, and school data**.

Clerk Organizations are not the authorization source for Quantora. The internal Quantora database remains authoritative for `school_id`, account status, teacher linkage, and application roles.

## Phase 1 audit findings

### Current client flow

- `src/features/auth/AuthView.tsx` renders Quantora's own email/password login and school-signup form.
- `src/App.tsx` sends login/signup requests to `/api/auth/login` and `/api/auth/signup`.
- Session restoration calls `/api/user/profile`; logout calls `/api/auth/logout`.
- The current forgot-password action only displays a message telling the user to contact the school administrator. It does not start a password-reset flow.
- The web client relies on an HttpOnly cookie. The Capacitor client uses a bearer token stored in OS secure storage through `src/lib/authStorage.ts`.

### Current server and credential model

- `server/authSession.ts` creates custom HMAC-signed `s1` sessions with a 12-hour expiry. Revocations are held in a process-local map.
- New passwords are stored using Quantora's custom scrypt format:
  `scrypt$<base64url-salt>$<base64url-derived-key>`.
- Older accounts may still use the legacy `simpleHash` format.
- `server.ts` owns the existing authentication routes and currently treats email verification as disabled/automatic.
- `server/teacherAuthRoutes.ts` activates teacher invitations and currently stores a Quantora password hash in `dugsiga_users`.

### Existing database and authorization model

- The existing `dugsiga_users` table contains the account email, password hash, verification flag, role, `school_id`, and optional `teacher_id`.
- Quantora already has application roles such as Super Admin, School Admin, Principal, Teacher, Accountant, Receptionist, Librarian, and Staff.
- The backend derives tenant identity from the authenticated server session. Existing protected handlers also apply `school_id` filters.
- The server uses a privileged Supabase key for database operations. That means the server must continue to enforce authentication, account status, permissions, and tenant boundaries on every protected operation; a Clerk-valid token alone must never grant access to a school.
- No Supabase schema, production account, or live credential was changed in Phase 1.

## Migration risks and controls

### Existing password hashes

Do **not** bulk-import the current custom scrypt strings as though they were a supported Clerk hash format. Clerk documents specific accepted formats, including `scrypt_firebase` and `scrypt_werkzeug`; Quantora's `scrypt$...` format is custom and must not be assumed compatible.

The migration must choose and test one of these controlled routes before cutover:

1. A verified legacy-login bridge: validate the password against the existing Quantora hash first, then provision/update that Clerk identity with the password supplied during that successful login, and establish a Clerk session using a documented supported flow.
2. A verified password re-enrollment/reset: import the account identity without claiming the old hash is portable, require a secure email verification and new password setup, and retain a safe rollback window.

The value `dugsiga_users.verified` must not automatically be treated as proof of a verified email: the current application sets it automatically and does not send a real verification message.

### Tenant and role authority

- Add a durable Clerk subject mapping (for example, `clerk_user_id`) to the internal account record only after migration design and backup review.
- Resolve every signed-in Clerk user to exactly one active Quantora account on the server.
- Load `school_id`, `role`, `teacher_id`, and account status from Supabase, not from browser state, request headers, or Clerk user-editable metadata.
- Continue to apply role permission checks and tenant filters to protected API routes.
- Reject missing, duplicated, inactive, or cross-school identity mappings.

### Capacitor mobile

The installed app is a Capacitor WebView, not a native React Native/Expo application. The Clerk React SDK's web flow must not be assumed to work in this environment without a proof of concept.

Before replacing native authentication, test on a real Android build:
- Clerk sign-in and sign-out inside the Capacitor app.
- Email verification and password-reset return links / deep links.
- Session restoration after force-close and device restart.
- Secure token use for API requests; no session token in localStorage.
- Expired/revoked sessions and offline/network-failure behavior.

The native path remains on the existing secure-storage implementation until those checks pass.

## Target architecture

1. **Clerk** validates identity, password, email verification, reset, and active session.
2. **Express** validates Clerk sessions on the server and resolves the Clerk subject to an internal Quantora account.
3. **Supabase** remains the source of truth for school membership, `school_id`, internal roles, account status, teacher linkage, and all school records.
4. **Quantora RBAC** continues to authorize each API operation. Clerk public metadata and client-supplied role/school values are never trusted.
5. The existing tenant-scoped API and data model remain in place; no module should need a separate Clerk Organization to function.

Official implementation references:
- [Clerk React + Vite quickstart](https://clerk.com/docs/react/getting-started/quickstart)
- [Clerk Express quickstart](https://clerk.com/docs/expressjs/getting-started/quickstart)
- [Clerk Express middleware reference](https://clerk.com/docs/reference/express/clerk-middleware)
- [Clerk supported password hash formats](https://clerk.com/docs/reference/backend/user/create-user)
- [Supabase: Clerk third-party authentication](https://supabase.com/docs/guides/auth/third-party/clerk)

## Delivery phases

### Phase 1 — Audit and preparation (this branch)

- Record the current authentication, database, roles, tenant, and mobile-session design.
- Create an isolated feature branch.
- Define migration safeguards and acceptance tests.
- Do not change production credentials, database schema, live sign-in behavior, or the main branch.

**Exit criteria:** the baseline is documented; the legacy auth remains intact; a Clerk application and its configuration can be added without exposing secrets in source control.

### Phase 2 — Clerk proof of concept (web, feature-flagged)

- Add pinned Clerk React and Express SDK dependencies.
- Add environment validation for public and secret Clerk keys; never expose the secret key to the browser.
- Prove sign-in, sign-out, session restoration, password reset, and server-side token validation on the web.
- Keep the legacy auth path available behind a controlled feature flag.
- Do not migrate or delete existing user credentials in this phase.

**Exit criteria:** web POC passes functional, security, and regression tests with Clerk enabled and legacy mode still recoverable.

### Phase 3 — Internal account linking and tenant/RBAC enforcement

- Design and apply a non-destructive `clerk_user_id` mapping migration after reviewing current account uniqueness and duplicates.
- Implement server-side Clerk-subject-to-Quantora-account resolution.
- Preserve all existing role mappings, teacher assignments, account status checks, and `school_id` isolation.
- Update administrator provisioning and teacher invitation/activation as idempotent workflows.
- Add cross-school access-denial regression tests.

**Exit criteria:** every Clerk identity maps to one permitted active Quantora account; tenant and role tests pass.

### Phase 4 — Capacitor Android proof of concept

- Integrate Clerk into the mobile build without changing the web-only public landing page.
- Validate native login, deep links, secure token storage, session restoration, and logout on a real Android device.
- Keep the existing native session path until Clerk's native WebView behavior is proven.

**Exit criteria:** Android session lifecycle passes the mobile tests and does not regress form/keyboard behavior.

### Phase 5 — Controlled migration and legacy retirement

- Select the tested password migration route.
- Migrate users in batches with audit logs and recovery handling.
- Verify real email ownership; do not trust the old automatic verification flag.
- Monitor sign-in failures, account mapping conflicts, and tenant authorization.
- Remove custom password/session code only after an agreed rollback window and complete regression coverage.

**Exit criteria:** active users can sign in and recover accounts, all authorization remains tenant-scoped, and the rollback window has closed safely.

## Phase 2 implementation boundary

The current Phase 2 branch adds a web-only, feature-flagged route at `/auth-poc`:

- Clerk React components handle development sign-in, sign-up, email verification, and built-in password recovery.
- Express verifies the Clerk bearer session only on `/api/auth/clerk-poc/verify`.
- The POC returns a Clerk subject/session identifier for test visibility only; it does not grant access to Supabase, school records, or Quantora roles.
- The old `/api/auth/login`, signup, profile, logout, teacher activation, custom sessions, and Capacitor secure-storage path remain unchanged.
- Enable locally with both `VITE_CLERK_AUTH_POC_ENABLED=true` and `CLERK_AUTH_POC_ENABLED=true`; keep both false on production until the POC is reviewed.
- npm and Bun dependency lockfiles have been regenerated. Phase 2 acceptance remains pending the current CI checks and browser tests.

## Required Clerk setup before Phase 2

Create a Clerk application in the Clerk Dashboard and configure its allowed development/production origins. Then add the keys directly to the appropriate secret stores (local ignored environment file and Render environment settings):

- `VITE_CLERK_PUBLISHABLE_KEY` — browser public key. The server mirrors it into `CLERK_PUBLISHABLE_KEY` for the Express SDK when the server alias is not set.
- `CLERK_SECRET_KEY` — server-only secret; never commit or paste into source files.\n- `VITE_CLERK_AUTH_POC_ENABLED=true` and `CLERK_AUTH_POC_ENABLED=true` — enable the local web-only proof of concept; do not set these on production.
- Clerk application domain / issuer information as required by the selected SDK configuration.

Do not send secret keys in chat or place them in GitHub. Do not enable Clerk in production until the POC and account-migration plan have passed review.

## Required regression gates

Run the repository's existing checks after each implementation phase:

```bash
npm run lint
npm run test:students-contract
npm run test:attendance-contract
npm run test:auth-cloud-contract
npm run test:tenant-boundary-contract
npm run build
node scripts/server-smoke.mjs
```

For mobile changes, also run:

```bash
npm run test:mobile-contract
npm run build:mobile
```

A phase is not complete when a required check fails. Report each command's real outcome; do not claim tests passed unless they were actually run.
