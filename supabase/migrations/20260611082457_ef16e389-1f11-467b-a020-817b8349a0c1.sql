CREATE OR REPLACE FUNCTION public.aggregate_and_purge_ratings(cutoff timestamptz)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rows_deleted integer := 0;
  v_min_day date;
  v_max_day date;
  v_cutoff_date date;
BEGIN
  -- Snapshot the rows to purge into a temp table so aggregation and delete
  -- see the same set, regardless of any concurrent inserts.
  CREATE TEMP TABLE _purge ON COMMIT DROP AS
  SELECT id, space_id, (created_at AT TIME ZONE 'UTC')::date AS day,
         noise, light, crowd, temp, flags, partial
  FROM public.ratings
  WHERE created_at < cutoff;

  SELECT count(*), min(day), max(day) INTO v_rows_deleted, v_min_day, v_max_day FROM _purge;

  IF v_rows_deleted = 0 THEN
    INSERT INTO public.deletion_log (job_name, ran_at, period_start, period_end, rows_deleted, notes)
    VALUES ('aggregate_and_purge_ratings', now(), (cutoff AT TIME ZONE 'UTC')::date,
            (cutoff AT TIME ZONE 'UTC')::date, 0, 'No raw rows older than cutoff');
    RETURN 0;
  END IF;

  v_cutoff_date := (cutoff AT TIME ZONE 'UTC')::date;

  -- Aggregate per (space_id, day) and merge into the daily aggregates table.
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
    GROUP BY space_id, day
  ),
  per_day_flags AS (
    SELECT space_id, day,
           jsonb_object_agg(flag, n) AS flag_counts
    FROM (
      SELECT space_id, day, flag, count(*)::int AS n
      FROM _purge, unnest(flags) AS flag
      GROUP BY space_id, day, flag
    ) f
    GROUP BY space_id, day
  )
  INSERT INTO public.space_aggregates_daily AS t (
    space_id, day, ratings_count, partial_count,
    noise_sum, noise_n, light_sum, light_n,
    crowd_sum, crowd_n, temp_sum, temp_n,
    flag_counts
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
          'Aggregated and purged raw ratings older than ' || cutoff::text);

  RETURN v_rows_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.aggregate_and_purge_ratings(timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.aggregate_and_purge_ratings(timestamptz) TO service_role;

-- Ensure (space_id, day) is unique so the ON CONFLICT above works.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'space_aggregates_daily'
      AND indexname = 'space_aggregates_daily_space_id_day_key'
  ) THEN
    CREATE UNIQUE INDEX space_aggregates_daily_space_id_day_key
      ON public.space_aggregates_daily (space_id, day);
  END IF;
END$$;