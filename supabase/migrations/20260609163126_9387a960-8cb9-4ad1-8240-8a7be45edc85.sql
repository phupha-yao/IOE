
-- Revoke anon write access; server functions will use the service role instead.
DROP POLICY IF EXISTS "Anyone can submit a rating" ON public.ratings;
DROP POLICY IF EXISTS "Anyone can register a device" ON public.devices;
DROP POLICY IF EXISTS "Anyone can update a device row" ON public.devices;

REVOKE INSERT ON public.ratings FROM anon, authenticated;
REVOKE INSERT, UPDATE ON public.devices FROM anon, authenticated;
