-- Link verified Clerk identities to existing Quantora school accounts.
-- Existing email, school_id, role, password hashes and tenant data are not changed.
BEGIN;

ALTER TABLE public.dugsiga_users
  ADD COLUMN IF NOT EXISTS clerk_user_id text;

CREATE UNIQUE INDEX IF NOT EXISTS dugsiga_users_clerk_user_id_uidx
  ON public.dugsiga_users (clerk_user_id)
  WHERE clerk_user_id IS NOT NULL;

COMMENT ON COLUMN public.dugsiga_users.clerk_user_id IS
  'Verified Clerk user ID linked by the server to this existing Quantora school account.';

COMMIT;
