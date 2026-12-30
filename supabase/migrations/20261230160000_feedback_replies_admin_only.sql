-- Disable user inserts on feedback_replies so feedback remains one-way (admin-only inserts).
DROP POLICY IF EXISTS feedback_replies_user_insert ON public.feedback_replies;
