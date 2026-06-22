
-- spaces
CREATE TABLE public.spaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  zone text NOT NULL,
  accent_hue numeric NOT NULL,
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.spaces TO anon, authenticated;
GRANT ALL ON public.spaces TO service_role;
ALTER TABLE public.spaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Spaces are publicly readable" ON public.spaces FOR SELECT USING (true);

-- ratings
CREATE TABLE public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  noise int,
  light int,
  crowd int,
  temp int,
  flags text[] NOT NULL DEFAULT '{}',
  note text,
  partial boolean NOT NULL DEFAULT false,
  elapsed_ms int,
  layout text NOT NULL DEFAULT 'chips',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.ratings TO anon, authenticated;
GRANT ALL ON public.ratings TO service_role;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit a rating" ON public.ratings FOR INSERT WITH CHECK (true);

CREATE INDEX ratings_space_device_idx ON public.ratings (space_id, device_id);
CREATE INDEX ratings_created_at_idx ON public.ratings (created_at DESC);

-- devices
CREATE TABLE public.devices (
  device_id text PRIMARY KEY,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  rating_count int NOT NULL DEFAULT 0,
  has_seen_passport boolean NOT NULL DEFAULT false
);
GRANT INSERT, UPDATE ON public.devices TO anon, authenticated;
GRANT ALL ON public.devices TO service_role;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can register a device" ON public.devices FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update a device row" ON public.devices FOR UPDATE USING (true) WITH CHECK (true);

-- seed IOE Library zones
INSERT INTO public.spaces (slug, name, zone, accent_hue, display_order) VALUES
  ('newsam-main',    'Newsam Library — Main Reading Room', 'Newsam Main',        145, 1),
  ('silent-study-lg','Silent Study (Lower Ground)',         'Silent Study',       250, 2),
  ('group-rooms',    'Group Study Rooms',                   'Group Rooms',         80, 3),
  ('ioe-cafe',       'IOE Cafe',                            'Cafe',                30, 4),
  ('jeffery-foyer',  'Jeffery Hall Foyer',                  'Jeffery Foyer',       85, 5),
  ('accessible',     'Accessible Spaces',                   'Accessible Spaces',  200, 6);
