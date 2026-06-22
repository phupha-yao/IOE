
DROP POLICY IF EXISTS "Anyone can submit feedback" ON public.feedback;
REVOKE INSERT ON public.feedback FROM anon, authenticated;
