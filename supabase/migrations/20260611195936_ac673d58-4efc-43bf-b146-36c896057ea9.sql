-- 1. Drop public SELECT policy that exposed device_id for the-gallery
DROP POLICY IF EXISTS "Public can read the-gallery ratings" ON public.ratings;

-- 2. Remove ratings from realtime publication (no more public broadcast of device_id/notes)
ALTER PUBLICATION supabase_realtime DROP TABLE public.ratings;

-- 3. Lock down direct EXECUTE on has_role. RLS still uses it (SECURITY DEFINER bypasses EXECUTE grant when invoked from policy expressions evaluated by the table owner), and we keep service_role for explicit RPC calls in server functions.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO service_role;