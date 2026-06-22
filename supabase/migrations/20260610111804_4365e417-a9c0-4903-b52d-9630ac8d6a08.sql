ALTER TABLE public.spaces ADD COLUMN IF NOT EXISTS image_url text;

CREATE TABLE IF NOT EXISTS public.space_facts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  key text NOT NULL,
  label text NOT NULL,
  icon text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS space_facts_space_idx ON public.space_facts(space_id, display_order);

GRANT SELECT ON public.space_facts TO anon, authenticated;
GRANT ALL ON public.space_facts TO service_role;

ALTER TABLE public.space_facts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Facts are publicly readable"
ON public.space_facts
FOR SELECT
TO public
USING (true);