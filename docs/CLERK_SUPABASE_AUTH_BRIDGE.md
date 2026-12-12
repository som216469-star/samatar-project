# Quantora Clerk account linking

This change links a verified Clerk identity to an existing row in `public.dugsiga_users`.
It does not create school accounts, change a user's role, or choose a tenant from browser input.

## Required release order

1. Review and merge the Quantora auth bridge pull request.
2. Apply `20261212190000_link_clerk_identity_to_school_accounts.sql` to the intended Supabase project.
   The migration adds a nullable `clerk_user_id` and a unique partial index. Existing account data is preserved.
3. Confirm the Clerk development instance and the Quantora server use matching publishable/secret keys in the server's secret manager.
4. Enable `VITE_CLERK_AUTH_POC_ENABLED=true` and `CLERK_AUTH_POC_ENABLED=true` only on the intended web environment; rebuild the web client after changing the Vite flag.
5. Open `/auth-poc`, sign in to Clerk using an email that already belongs to a verified Quantora account, verify the primary email, then select **Ku xidh akoonka Quantora**.

## Security behavior

- Express verifies the Clerk session; the server reads the user's verified primary email from Clerk's Backend API.
- The server finds the existing account by that exact normalized email. Unknown emails are denied; no school account is created automatically.
- `school_id`, `role`, and `teacher_id` are read only from Supabase. Browser-provided values are ignored.
- A conditional update and unique index prevent the same account or Clerk identity being linked to two different records.
- Teachers must have an active teacher row inside the same `school_id`.
- On success, Quantora issues its existing signed HttpOnly `dugsi_session` cookie so existing server routes and tenant checks continue working.
- Clerk sign-out also calls Quantora logout so the application cookie is cleared.
- The native Capacitor app and its current login flow are unchanged.

## Important boundary

This is the **Clerk identity-to-existing-Supabase-account bridge** for Quantora's current Express/service-role architecture. It is not yet a migration of every database request to a Clerk JWT via Supabase's Third-Party Auth/RLS integration. Do not remove the current server-side tenant filters or expose the Supabase service key. A direct Supabase Third-Party Auth rollout requires a separately tested RLS and data-access migration.
