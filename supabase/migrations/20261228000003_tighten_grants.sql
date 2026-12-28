-- Row rules already block these; remove the unused table grants as a second lock.
REVOKE ALL ON public.campaigns, public.private_details, public.user_roles FROM anon;
REVOKE ALL ON public.user_roles FROM authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.campaigns, public.private_details, public.content_items FROM authenticated;
