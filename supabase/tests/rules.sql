-- Access-rule tests. Run on a throwaway database that has all migrations applied:
--   psql -v ON_ERROR_STOP=1 -d <test db> -f supabase/tests/rules.sql
BEGIN;
CREATE FUNCTION pg_temp.as_user(u uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.sub', u::text, true), set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true) $$;
CREATE FUNCTION pg_temp.fails(q text, why text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE n integer;
BEGIN
  BEGIN EXECUTE q; GET DIAGNOSTICS n = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN RETURN; END;
  IF n > 0 THEN RAISE EXCEPTION 'RULE BROKEN: %', why; END IF;
END $$;
CREATE FUNCTION pg_temp.is(a bigint, b bigint, what text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF a IS DISTINCT FROM b THEN RAISE EXCEPTION 'EXPECTED % GOT %: %', b, a, what; END IF; END $$;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
 ('00000000-0000-0000-0000-00000000000a','c@t.t','{"name":"Creator","role":"creator"}'),
 ('00000000-0000-0000-0000-00000000000b','b@t.t','{"name":"Brand","role":"brand"}'),
 ('00000000-0000-0000-0000-00000000000c','m@t.t','{"name":"Manager","role":"manager"}'),
 ('00000000-0000-0000-0000-00000000000d','s@t.t','{"name":"","role":"admin"}');
INSERT INTO private.server_secret (sha256) VALUES (encode(sha256('test-secret'), 'hex')) ON CONFLICT (id) DO UPDATE SET sha256 = EXCLUDED.sha256;
SET LOCAL ROLE authenticated;

-- stranger: odd sign-up data falls back safely, email never becomes the public name
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
SELECT pg_temp.is(count(*), 1, 'fallback profile') FROM public.profiles WHERE user_id = auth.uid() AND role = 'creator' AND name = 'New member';

-- creator sets up
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
INSERT INTO public.private_details (user_id, upi_id) VALUES (auth.uid(), 'c@upi');
INSERT INTO public.social_accounts (id, user_id, platform, handle, followers) VALUES
 ('00000000-0000-0000-0000-0000000000a1', auth.uid(), 'instagram', 'c', 1000), ('00000000-0000-0000-0000-0000000000a2', auth.uid(), 'whatsapp', '+910000000000', 0);
INSERT INTO public.content_items (id, user_id, platform, title) VALUES ('00000000-0000-0000-0000-0000000000a3', auth.uid(), 'instagram', 'Idea');
INSERT INTO public.revenue_entries (user_id, amount) VALUES (auth.uid(), 500);
SELECT pg_temp.is(count(*), 2, 'snapshots') FROM public.account_snapshots;
SELECT pg_temp.fails($$UPDATE public.profiles SET vibe_score = 100$$, 'own score');
SELECT pg_temp.fails($$UPDATE public.profiles SET role = 'brand'$$, 'own role');
SELECT pg_temp.fails($$SELECT upi_id FROM public.profiles$$, 'payout columns on profiles');
SELECT pg_temp.fails($$INSERT INTO public.social_accounts (user_id, platform, handle, source) VALUES (auth.uid(), 'x', 'fake', 'api')$$, 'fake verified account');
SELECT pg_temp.fails($$INSERT INTO public.content_items (user_id, platform, title, source) VALUES (auth.uid(), 'x', 'fake', 'api')$$, 'fake verified post');
SELECT pg_temp.fails($$INSERT INTO public.notifications (recipient_id, type, message) VALUES ('00000000-0000-0000-0000-00000000000b','x','spam')$$, 'forged notification');
SELECT pg_temp.fails($$SELECT * FROM private.social_tokens$$, 'token table');
SELECT pg_temp.fails($$SELECT * FROM public.server_accounts('guess')$$, 'token function without the secret');

-- stranger sees reach, nothing private
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
SELECT pg_temp.is(count(*), 1, 'only public accounts') FROM public.social_accounts;
SELECT pg_temp.is(count(*), 0, 'private details') FROM public.private_details;
SELECT pg_temp.is(count(*), 0, 'content') FROM public.content_items;
SELECT pg_temp.is(count(*), 0, 'revenue') FROM public.revenue_entries;
SELECT pg_temp.fails($$INSERT INTO public.content_items (user_id, platform, title) VALUES ('00000000-0000-0000-0000-00000000000a','x','x')$$, 'write to a stranger');

-- manager offers, cannot self-accept, creator accepts
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
INSERT INTO public.team_members (id, owner_id, member_id, role, initiated_by) VALUES
 ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-00000000000a', auth.uid(), 'editor', auth.uid());
SELECT pg_temp.fails($$SELECT public.accept_team_invite('00000000-0000-0000-0000-0000000000c1')$$, 'self-accept');
SELECT pg_temp.fails($$UPDATE public.team_members SET status = 'active'$$, 'direct activation');
SELECT pg_temp.is(count(*), 0, 'invited is not yet access') FROM public.content_items;
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
SELECT public.accept_team_invite('00000000-0000-0000-0000-0000000000c1');
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
SELECT pg_temp.is(count(*), 1, 'editor reads content') FROM public.content_items;
SELECT pg_temp.is(count(*), 0, 'editor sees no revenue') FROM public.revenue_entries;
UPDATE public.content_items SET title = 'Better idea';
SELECT pg_temp.is(count(*), 1, 'editor edits') FROM public.content_items WHERE title = 'Better idea';
SELECT pg_temp.is(count(*), 0, 'editor sees no payout details') FROM public.private_details;

-- campaign, application, contract, payment
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
INSERT INTO public.campaigns (id, brand_id, title, status, total_budget) SELECT '00000000-0000-0000-0000-0000000000b1', id, 'Launch', 'active', 50000 FROM public.profiles WHERE user_id = auth.uid();
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
INSERT INTO public.campaign_applications (id, campaign_id, creator_id, pitch, rate) SELECT '00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000b1', id, 'Hi', 10001 FROM public.profiles WHERE user_id = auth.uid();
SELECT pg_temp.fails($$SELECT public.decide_application('00000000-0000-0000-0000-0000000000b2', true)$$, 'creator accepts own application');
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
SELECT pg_temp.is(count(*), 0, 'stranger sees applications') FROM public.campaign_applications;
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
SELECT public.decide_application('00000000-0000-0000-0000-0000000000b2', true);
SELECT pg_temp.is(sum(amount), 10001, 'milestones add up') FROM public.milestones;
SELECT pg_temp.fails($$SELECT public.respond_contract(id, true) FROM public.contracts$$, 'brand accepts for creator');
SELECT pg_temp.fails($$UPDATE public.contracts SET total_amount = 1$$, 'brand rewrites amount');
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
SELECT pg_temp.fails($$SELECT public.update_milestone(id, 'submit', 'https://x.y') FROM public.milestones LIMIT 1$$, 'submit before accepting');
SELECT public.respond_contract(id, true) FROM public.contracts;
SELECT public.update_milestone(id, 'submit', 'https://x.y') FROM public.milestones;
SELECT pg_temp.fails($$SELECT public.update_milestone(id, 'approve') FROM public.milestones LIMIT 1$$, 'creator approves own work');
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
SELECT public.update_milestone(id, 'approve') FROM public.milestones;
SELECT public.update_milestone(id, 'mark_paid') FROM public.milestones;
SELECT pg_temp.is(count(*), 1, 'contract completes') FROM public.contracts WHERE status = 'completed';
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
SELECT pg_temp.is(sum(amount)::bigint, 10501, 'payments land in revenue') FROM public.revenue_entries;
UPDATE public.notifications SET read_at = now();
SELECT pg_temp.is(count(*), 0, 'mark read') FROM public.notifications WHERE read_at IS NULL;

-- messages
SELECT public.start_conversation('00000000-0000-0000-0000-00000000000b');
INSERT INTO public.messages (conversation_id, sender_id, body) SELECT id, auth.uid(), 'Hello' FROM public.conversations;
SELECT pg_temp.fails($$INSERT INTO public.messages (conversation_id, sender_id, body) SELECT id, '00000000-0000-0000-0000-00000000000b', 'forged' FROM public.conversations$$, 'forged sender');
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
SELECT pg_temp.is(count(*), 0, 'stranger reads messages') FROM public.messages;
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
SELECT public.mark_conversation_read(id) FROM public.conversations;
SELECT pg_temp.is(count(*), 1, 'read receipt') FROM public.messages WHERE read_at IS NOT NULL;

-- AI limit
SELECT public.use_ai_credit() FROM generate_series(1, 25);
SELECT pg_temp.fails($$SELECT public.use_ai_credit()$$, 'daily AI limit');

-- server functions, called without a user
RESET ROLE; SET LOCAL ROLE anon; SELECT set_config('request.jwt.sub', '', true);
SELECT pg_temp.fails($$SELECT id FROM public.profiles$$, 'anonymous profiles');
SELECT public.server_save_account('test-secret','00000000-0000-0000-0000-00000000000a','youtube','UC1','chan',NULL,50,'tok','ref',now());
SELECT public.server_save_sync('test-secret', id, 60, '[{"external_id":"v1","kind":"short","title":"T","views":100,"likes":10}]', '[{"amount":12.5,"received_on":"2026-01-31"}]', NULL, NULL, NULL) FROM public.server_accounts('test-secret');
SELECT public.server_save_sync('test-secret', id, 60, '[{"external_id":"v1","kind":"short","title":"T","views":200,"likes":10}]', '[{"amount":13.5,"received_on":"2026-01-31"}]', NULL, NULL, NULL) FROM public.server_accounts('test-secret');
RESET ROLE;
SELECT pg_temp.is(max(views), 200, 'sync updates in place') FROM public.content_items WHERE external_id = 'v1';
SELECT pg_temp.is(count(*), 1, 'sync stats') FROM public.social_accounts WHERE platform = 'youtube' AND engagement_rate = 5 AND avg_views = 200 AND followers = 60;

-- automations: private settings, each reminder once, and only for people who want it
SELECT set_config('request.jwt.claims', '', true);
INSERT INTO public.content_items (user_id, platform, kind, title, status, scheduled_for) VALUES
 ('00000000-0000-0000-0000-00000000000a','instagram','reel','Due today','scheduled', now()),
 ('00000000-0000-0000-0000-00000000000c','instagram','reel','Muted','scheduled', now());
SET LOCAL ROLE authenticated;
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
INSERT INTO public.automation_settings (user_id, switched_off) VALUES (auth.uid(), '{post}');
SELECT pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
SELECT pg_temp.is(count(*), 0, 'other people''s automation settings') FROM public.automation_settings;
SELECT pg_temp.fails($$SELECT public.server_daily('wrong')$$, 'daily job without the secret');
SELECT pg_temp.fails($$SELECT * FROM public.server_account_to_refresh('wrong','youtube','UC1')$$, 'tokens without the secret');
RESET ROLE;
SELECT public.server_daily('test-secret');
SELECT pg_temp.is(count(*), 1, 'post reminder') FROM public.notifications WHERE type = 'reminder_post' AND recipient_id = '00000000-0000-0000-0000-00000000000a';
SELECT pg_temp.is(count(*), 0, 'muted reminder') FROM public.notifications WHERE type = 'reminder_post' AND recipient_id = '00000000-0000-0000-0000-00000000000c';
SELECT pg_temp.is(public.server_daily('test-secret'), 0, 'second run sends nothing');
SELECT pg_temp.is(count(*), 0, 'just synced account is left alone') FROM public.server_account_to_refresh('test-secret','youtube','UC1');
UPDATE public.social_accounts SET last_synced_at = now() - interval '1 hour' WHERE external_id = 'UC1';
SELECT pg_temp.is(count(*), 1, 'stale account is refreshed') FROM public.server_account_to_refresh('test-secret','youtube','UC1');
ROLLBACK;
\echo ALL RULES HOLD
