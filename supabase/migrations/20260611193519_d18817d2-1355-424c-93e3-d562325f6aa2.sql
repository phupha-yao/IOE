
-- Seed The Gallery space (idempotent)
INSERT INTO public.spaces (slug, name, zone, accent_hue, display_order, image_url)
VALUES (
  'the-gallery',
  'The Gallery',
  'Pitch demo',
  340,
  -1,
  '/__l5e/assets-v1/6166ccdd-f95b-49b3-bd8d-aedd271e5928/the-gallery.jpg'
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  zone = EXCLUDED.zone,
  accent_hue = EXCLUDED.accent_hue,
  display_order = EXCLUDED.display_order,
  image_url = EXCLUDED.image_url;

-- Realtime: ensure ratings is in the publication, with full row payload
ALTER TABLE public.ratings REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'ratings'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.ratings';
  END IF;
END $$;

-- Public read of ratings, scoped to The Gallery only
GRANT SELECT ON public.ratings TO anon;

DROP POLICY IF EXISTS "Public can read the-gallery ratings" ON public.ratings;
CREATE POLICY "Public can read the-gallery ratings"
  ON public.ratings
  FOR SELECT
  TO anon, authenticated
  USING (space_id IN (SELECT id FROM public.spaces WHERE slug = 'the-gallery'));
