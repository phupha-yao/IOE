ALTER TABLE public.ratings
  ADD COLUMN included_in_public BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN review_reason TEXT,
  ADD COLUMN note_visible BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN moderated_at TIMESTAMPTZ,
  ADD COLUMN moderated_by UUID;

ALTER TABLE public.ratings
  ADD CONSTRAINT ratings_review_reason_length CHECK (review_reason IS NULL OR char_length(review_reason) <= 120);

CREATE INDEX ratings_device_space_created_idx
  ON public.ratings (device_id, space_id, created_at DESC);
CREATE INDEX ratings_public_created_idx
  ON public.ratings (space_id, created_at DESC)
  WHERE included_in_public = true;

CREATE TABLE public.rating_moderation_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rating_id UUID NOT NULL REFERENCES public.ratings(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL,
  included_in_public BOOLEAN NOT NULL,
  note_visible BOOLEAN NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 280),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.rating_moderation_log TO authenticated;
GRANT ALL ON public.rating_moderation_log TO service_role;
ALTER TABLE public.rating_moderation_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read rating moderation log"
  ON public.rating_moderation_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can add rating moderation log"
  ON public.rating_moderation_log FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND actor_id = auth.uid());

CREATE OR REPLACE FUNCTION public.aggregate_and_purge_ratings(cutoff timestamp with time zone)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rows_deleted integer := 0;
  v_min_day date;
  v_cutoff_date date;
BEGIN
  CREATE TEMP TABLE _purge ON COMMIT DROP AS
  SELECT id, space_id, (created_at AT TIME ZONE 'UTC')::date AS day,
         noise, light, crowd, temp, flags, partial, included_in_public
  FROM public.ratings
  WHERE created_at < cutoff;

  SELECT count(*), min(day) INTO v_rows_deleted, v_min_day FROM _purge;

  IF v_rows_deleted = 0 THEN
    INSERT INTO public.deletion_log (job_name, ran_at, period_start, period_end, rows_deleted, notes)
    VALUES ('aggregate_and_purge_ratings', now(), (cutoff AT TIME ZONE 'UTC')::date,
            (cutoff AT TIME ZONE 'UTC')::date, 0, 'No raw rows older than cutoff');
    RETURN 0;
  END IF;

  v_cutoff_date := (cutoff AT TIME ZONE 'UTC')::date;

  WITH per_day AS (
    SELECT
      space_id,
      day,
      count(*)::int AS ratings_count,
      count(*) FILTER (WHERE partial)::int AS partial_count,
      coalesce(sum(noise), 0)::int AS noise_sum,
      count(noise)::int AS noise_n,
      coalesce(sum(light), 0)::int AS light_sum,
      count(light)::int AS light_n,
      coalesce(sum(crowd), 0)::int AS crowd_sum,
      count(crowd)::int AS crowd_n,
      coalesce(sum(temp), 0)::int AS temp_sum,
      count(temp)::int AS temp_n
    FROM _purge
    WHERE included_in_public = true
    GROUP BY space_id, day
  ),
  per_day_flags AS (
    SELECT space_id, day, jsonb_object_agg(flag, n) AS flag_counts
    FROM (
      SELECT space_id, day, flag, count(*)::int AS n
      FROM _purge, unnest(flags) AS flag
      WHERE included_in_public = true
      GROUP BY space_id, day, flag
    ) f
    GROUP BY space_id, day
  )
  INSERT INTO public.space_aggregates_daily AS t (
    space_id, day, ratings_count, partial_count,
    noise_sum, noise_n, light_sum, light_n,
    crowd_sum, crowd_n, temp_sum, temp_n, flag_counts
  )
  SELECT pd.space_id, pd.day, pd.ratings_count, pd.partial_count,
         pd.noise_sum, pd.noise_n, pd.light_sum, pd.light_n,
         pd.crowd_sum, pd.crowd_n, pd.temp_sum, pd.temp_n,
         coalesce(pf.flag_counts, '{}'::jsonb)
  FROM per_day pd
  LEFT JOIN per_day_flags pf USING (space_id, day)
  ON CONFLICT (space_id, day) DO UPDATE SET
    ratings_count = t.ratings_count + EXCLUDED.ratings_count,
    partial_count = t.partial_count + EXCLUDED.partial_count,
    noise_sum = t.noise_sum + EXCLUDED.noise_sum,
    noise_n = t.noise_n + EXCLUDED.noise_n,
    light_sum = t.light_sum + EXCLUDED.light_sum,
    light_n = t.light_n + EXCLUDED.light_n,
    crowd_sum = t.crowd_sum + EXCLUDED.crowd_sum,
    crowd_n = t.crowd_n + EXCLUDED.crowd_n,
    temp_sum = t.temp_sum + EXCLUDED.temp_sum,
    temp_n = t.temp_n + EXCLUDED.temp_n,
    flag_counts = (
      SELECT jsonb_object_agg(k, coalesce((t.flag_counts->>k)::int, 0) + coalesce((EXCLUDED.flag_counts->>k)::int, 0))
      FROM (
        SELECT k FROM jsonb_object_keys(t.flag_counts) k
        UNION
        SELECT k FROM jsonb_object_keys(EXCLUDED.flag_counts) k
      ) keys
    );

  DELETE FROM public.ratings WHERE id IN (SELECT id FROM _purge);

  INSERT INTO public.deletion_log (job_name, ran_at, period_start, period_end, rows_deleted, notes)
  VALUES ('aggregate_and_purge_ratings', now(), v_min_day, v_cutoff_date, v_rows_deleted,
          'Aggregated included ratings and purged all raw ratings older than ' || cutoff::text);

  RETURN v_rows_deleted;
END;
$function$;