-- Automations: which reminders each person wants, and the daily job that sends them.
CREATE TABLE public.automation_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  switched_off text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.automation_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.automation_settings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.automation_settings TO authenticated;
CREATE POLICY "Owner only" ON public.automation_settings FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE FUNCTION private.wants(person uuid, automation text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT NOT EXISTS (SELECT 1 FROM public.automation_settings s
    WHERE s.user_id = person AND automation = ANY (s.switched_off))
$$;

-- Sends each reminder at most once. Days are counted in Indian time.
CREATE FUNCTION public.server_daily(secret text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE n integer; today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  PERFORM private.check_server(secret);
  WITH due AS (
    SELECT c.user_id AS who, 'reminder_post' AS kind,
      'Planned for today: "' || left(c.title, 120) || '".' AS body, NULL::uuid AS contract
    FROM public.content_items c
    WHERE c.status = 'scheduled' AND (c.scheduled_for AT TIME ZONE 'Asia/Kolkata')::date = today
      AND private.wants(c.user_id, 'post')
    UNION ALL
    SELECT c.creator_id, 'reminder_deadline',
      '"' || left(c.title, 120) || '" is due on ' || to_char(c.deadline AT TIME ZONE 'Asia/Kolkata', 'FMDD Mon') || '.', c.id
    FROM public.contracts c
    WHERE c.status = 'active' AND (c.deadline AT TIME ZONE 'Asia/Kolkata')::date BETWEEN today AND today + 2
      AND private.wants(c.creator_id, 'deadline')
    UNION ALL
    SELECT c.brand_id, 'reminder_approval',
      '"' || left(m.title, 60) || '" on "' || left(c.title, 60) || '" has been waiting for your review for two days.', c.id
    FROM public.milestones m JOIN public.contracts c ON c.id = m.contract_id
    WHERE m.status = 'in_review' AND c.status = 'active' AND private.wants(c.brand_id, 'approval')
      AND (SELECT max(x.created_at) FROM public.notifications x
        WHERE x.contract_id = c.id AND x.type = 'milestone_in_review') < now() - interval '2 days'
    UNION ALL
    SELECT c.user_id, 'breakout_post',
      '"' || left(c.title, 120) || '" has more than twice your usual views. A follow-up could ride on it.', NULL
    FROM public.content_items c
    JOIN LATERAL (SELECT avg(p.views) AS mean, count(*) AS posts FROM (
        SELECT o.views FROM public.content_items o
        WHERE o.user_id = c.user_id AND o.platform = c.platform AND o.status = 'published' AND o.id <> c.id AND o.views > 0
        ORDER BY o.published_at DESC LIMIT 20) p) usual ON usual.posts >= 5
    WHERE c.status = 'published' AND c.published_at > now() - interval '7 days'
      AND c.views > 2 * usual.mean AND private.wants(c.user_id, 'breakout')
  )
  INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at, contract_id)
    SELECT DISTINCT d.who, d.kind, d.body, 'in_app', 'sent', now(), d.contract FROM due d
    WHERE NOT EXISTS (SELECT 1 FROM public.notifications x
      WHERE x.recipient_id = d.who AND x.type = d.kind AND x.message = d.body
        AND x.created_at > now() - interval '30 days');
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- One connected account by the platform's own id, for live updates sent by Meta.
-- Returns nothing when it was refreshed in the last five minutes, so a busy comment section cannot flood us.
CREATE FUNCTION public.server_account_to_refresh(secret text, p_platform text, p_external_id text)
RETURNS TABLE (id uuid, user_id uuid, platform text, external_id text, access_token text, refresh_token text, expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM private.check_server(secret);
  RETURN QUERY SELECT a.id, a.user_id, a.platform, a.external_id, t.access_token, t.refresh_token, t.expires_at
    FROM public.social_accounts a JOIN private.social_tokens t ON t.account_id = a.id
    WHERE a.platform = p_platform AND a.external_id = p_external_id
      AND (a.last_synced_at IS NULL OR a.last_synced_at < now() - interval '5 minutes');
END $$;

REVOKE EXECUTE ON FUNCTION private.wants(uuid, text) FROM PUBLIC, anon, authenticated;
CREATE INDEX ON public.social_accounts (platform, external_id);
-- Screens update by themselves when a sync brings something new.
ALTER PUBLICATION supabase_realtime ADD TABLE public.social_accounts, public.content_items, public.revenue_entries;
