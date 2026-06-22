-- 1. Role enum + user_roles table
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- has_role helper (security definer to avoid recursive RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Admins can read all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can read their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- 2. Aggregates table (one row per space per day)
CREATE TABLE public.space_aggregates_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  day date NOT NULL,
  ratings_count integer NOT NULL DEFAULT 0,
  partial_count integer NOT NULL DEFAULT 0,
  noise_sum integer NOT NULL DEFAULT 0,
  noise_n integer NOT NULL DEFAULT 0,
  light_sum integer NOT NULL DEFAULT 0,
  light_n integer NOT NULL DEFAULT 0,
  crowd_sum integer NOT NULL DEFAULT 0,
  crowd_n integer NOT NULL DEFAULT 0,
  temp_sum integer NOT NULL DEFAULT 0,
  temp_n integer NOT NULL DEFAULT 0,
  flag_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (space_id, day)
);

CREATE INDEX space_aggregates_daily_day_idx ON public.space_aggregates_daily (day);
CREATE INDEX space_aggregates_daily_space_id_idx ON public.space_aggregates_daily (space_id);

GRANT SELECT ON public.space_aggregates_daily TO authenticated;
GRANT ALL ON public.space_aggregates_daily TO service_role;

ALTER TABLE public.space_aggregates_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read aggregates"
  ON public.space_aggregates_daily FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 3. Deletion log
CREATE TABLE public.deletion_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name text NOT NULL,
  ran_at timestamptz NOT NULL DEFAULT now(),
  period_start date NOT NULL,
  period_end date NOT NULL,
  rows_deleted integer NOT NULL DEFAULT 0,
  notes text
);

CREATE INDEX deletion_log_ran_at_idx ON public.deletion_log (ran_at DESC);

GRANT SELECT ON public.deletion_log TO authenticated;
GRANT ALL ON public.deletion_log TO service_role;

ALTER TABLE public.deletion_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read deletion log"
  ON public.deletion_log FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 4. Lock down raw ratings + devices: admin-only read via PostgREST.
-- (Service role still bypasses RLS for the rating-submission server fn.)
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read raw ratings"
  ON public.ratings FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can read devices"
  ON public.devices FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger for aggregates
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER space_aggregates_daily_touch
  BEFORE UPDATE ON public.space_aggregates_daily
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();