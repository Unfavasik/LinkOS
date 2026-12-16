BEGIN;

-- This check runs inside PostgreSQL, so direct PostgREST/API inserts cannot
-- bypass browser-side email validation. Keep it immutable for CHECK constraints.
CREATE OR REPLACE FUNCTION public.linkos_is_valid_email(p_email text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
PARALLEL SAFE
SET search_path = pg_catalog
AS $function$
  SELECT char_length(p_email) <= 254
     AND p_email = btrim(p_email)
     AND char_length(split_part(p_email, '@', 1)) BETWEEN 1 AND 64
     AND p_email ~* $email_regex$^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Z0-9]([A-Z0-9-]{0,61}[A-Z0-9])?(\.[A-Z0-9]([A-Z0-9-]{0,61}[A-Z0-9])?)+$email_regex$;
$function$;

REVOKE ALL ON FUNCTION public.linkos_is_valid_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.linkos_is_valid_email(text) TO anon, authenticated;

DO $migration$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_tickets_email_valid_chk' AND conrelid = 'public.support_tickets'::regclass) THEN
    ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_email_valid_chk
      CHECK (email IS NOT NULL AND public.linkos_is_valid_email(email));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_tickets_name_length_chk' AND conrelid = 'public.support_tickets'::regclass) THEN
    ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_name_length_chk
      CHECK (name IS NOT NULL AND char_length(btrim(name)) BETWEEN 1 AND 200);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_tickets_subject_length_chk' AND conrelid = 'public.support_tickets'::regclass) THEN
    ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_subject_length_chk
      CHECK (subject IS NOT NULL AND char_length(btrim(subject)) BETWEEN 1 AND 180);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_tickets_message_length_chk' AND conrelid = 'public.support_tickets'::regclass) THEN
    ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_message_length_chk
      CHECK (message IS NOT NULL AND char_length(btrim(message)) BETWEEN 1 AND 10000);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_tickets_category_valid_chk' AND conrelid = 'public.support_tickets'::regclass) THEN
    ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_category_valid_chk
      CHECK (category IS NOT NULL AND category IN ('general', 'account', 'billing', 'technical', 'bug', 'feature_request'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_email_valid_chk' AND conrelid = 'public.feedback'::regclass) THEN
    ALTER TABLE public.feedback ADD CONSTRAINT feedback_email_valid_chk
      CHECK (email IS NULL OR email = '' OR public.linkos_is_valid_email(email));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_message_length_chk' AND conrelid = 'public.feedback'::regclass) THEN
    ALTER TABLE public.feedback ADD CONSTRAINT feedback_message_length_chk
      CHECK (message IS NOT NULL AND char_length(btrim(message)) BETWEEN 5 AND 10000);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_type_valid_chk' AND conrelid = 'public.feedback'::regclass) THEN
    ALTER TABLE public.feedback ADD CONSTRAINT feedback_type_valid_chk
      CHECK (feedback_type IS NOT NULL AND feedback_type IN ('general', 'bug', 'feature_request', 'testimonial', 'complaint'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_name_length_chk' AND conrelid = 'public.feedback'::regclass) THEN
    ALTER TABLE public.feedback ADD CONSTRAINT feedback_name_length_chk
      CHECK (name IS NULL OR char_length(btrim(name)) BETWEEN 1 AND 200);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'admins_email_valid_chk' AND conrelid = 'public.admins'::regclass) THEN
    ALTER TABLE public.admins ADD CONSTRAINT admins_email_valid_chk
      CHECK (email IS NOT NULL AND public.linkos_is_valid_email(email));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'admin_invites_email_valid_chk' AND conrelid = 'public.admin_invites'::regclass) THEN
    ALTER TABLE public.admin_invites ADD CONSTRAINT admin_invites_email_valid_chk
      CHECK (email IS NOT NULL AND public.linkos_is_valid_email(email));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_email_valid_chk' AND conrelid = 'public.profiles'::regclass) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_email_valid_chk
      CHECK (email IS NULL OR email = '' OR public.linkos_is_valid_email(email));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_profiles_email_valid_chk' AND conrelid = 'public.user_profiles'::regclass) THEN
    ALTER TABLE public.user_profiles ADD CONSTRAINT user_profiles_email_valid_chk
      CHECK (email IS NULL OR email = '' OR public.linkos_is_valid_email(email));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customers_email_valid_chk' AND conrelid = 'public.customers'::regclass) THEN
    ALTER TABLE public.customers ADD CONSTRAINT customers_email_valid_chk
      CHECK (email IS NULL OR email = '' OR public.linkos_is_valid_email(email));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'account_deletion_requests_email_valid_chk' AND conrelid = 'public.account_deletion_requests'::regclass) THEN
    ALTER TABLE public.account_deletion_requests ADD CONSTRAINT account_deletion_requests_email_valid_chk
      CHECK (email IS NULL OR email = '' OR public.linkos_is_valid_email(email));
  END IF;
END
$migration$;

COMMIT;
