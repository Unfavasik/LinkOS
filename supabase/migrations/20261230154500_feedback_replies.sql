-- Enable two-way conversation replies on user feedback submissions.
CREATE TABLE IF NOT EXISTS public.feedback_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES public.feedback(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_role text NOT NULL CHECK (sender_role IN ('user', 'admin')),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feedback_replies_feedback_created
  ON public.feedback_replies (feedback_id, created_at ASC);

ALTER TABLE public.feedback_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS feedback_replies_select ON public.feedback_replies;
CREATE POLICY feedback_replies_select ON public.feedback_replies
  FOR SELECT
  TO authenticated
  USING (
    public.is_linkos_staff()
    OR EXISTS (
      SELECT 1 FROM public.feedback f
      WHERE f.id = feedback_id
        AND f.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS feedback_replies_user_insert ON public.feedback_replies;
CREATE POLICY feedback_replies_user_insert ON public.feedback_replies
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_role = 'user'
    AND user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.feedback f
      WHERE f.id = feedback_id
        AND f.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS feedback_replies_staff_insert ON public.feedback_replies;
CREATE POLICY feedback_replies_staff_insert ON public.feedback_replies
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_role = 'admin'
    AND public.is_linkos_staff()
  );

DROP POLICY IF EXISTS feedback_replies_staff_delete ON public.feedback_replies;
CREATE POLICY feedback_replies_staff_delete ON public.feedback_replies
  FOR DELETE
  TO authenticated
  USING (public.is_linkos_staff());
