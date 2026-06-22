REVOKE ALL ON FUNCTION public.aggregate_and_purge_ratings(timestamp with time zone) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.aggregate_and_purge_ratings(timestamp with time zone) FROM anon;
REVOKE ALL ON FUNCTION public.aggregate_and_purge_ratings(timestamp with time zone) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.aggregate_and_purge_ratings(timestamp with time zone) TO service_role;