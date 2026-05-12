
CREATE TABLE IF NOT EXISTS public.tool_states (
  tool_key text PRIMARY KEY,
  paused boolean NOT NULL DEFAULT false,
  message text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.tool_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated reads tool states"
  ON public.tool_states FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins manage tool states"
  ON public.tool_states FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.tool_states (tool_key, paused) VALUES
  ('validator', false), ('page-builder', false), ('prompts', false),
  ('images', false), ('videos', false), ('audit', false),
  ('suppliers', false), ('growth', false), ('assistant', false)
ON CONFLICT (tool_key) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON public.activity_logs(user_id, created_at DESC);
