-- Yukt platform: connected accounts, content, revenue, messages, teams, applications.
-- Also closes access gaps left by the first migrations.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

------------------------------------------------------------------------------
-- Profiles
------------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS headline text,
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS niches text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS languages text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS rate_from integer CHECK (rate_from IS NULL OR rate_from >= 0),
  ADD COLUMN IF NOT EXISTS available boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS onboarded boolean NOT NULL DEFAULT false;

-- Payout and contact details used to sit on profiles, which every signed-in user can read.
CREATE TABLE public.private_details (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  upi_id text,
  gstin text,
  phone text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.private_details (user_id, upi_id, gstin)
  SELECT user_id, upi_id, gstin FROM public.profiles WHERE upi_id IS NOT NULL OR gstin IS NOT NULL;
ALTER TABLE public.private_details ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner only" ON public.private_details FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- Profiles are created by the sign-up trigger. Role and score are not self-editable.
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, user_id, name, avatar_url, role, headline, bio, location, website, niches,
  languages, rate_from, available, onboarded, created_at) ON public.profiles TO authenticated;
GRANT UPDATE (name, avatar_url, headline, bio, location, website, niches, languages,
  rate_from, available, onboarded) ON public.profiles TO authenticated;

-- Accounts made before the sign-up trigger existed.
INSERT INTO public.profiles (user_id, name)
  SELECT u.id, COALESCE(u.raw_user_meta_data->>'name', split_part(u.email, '@', 1), 'New member')
  FROM auth.users u ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
  SELECT p.user_id, p.role FROM public.profiles p ON CONFLICT DO NOTHING;

-- Never put an email address into the public name field.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r public.app_role := 'creator';
BEGIN
  IF NEW.raw_user_meta_data->>'role' IN ('creator','brand','manager') THEN
    r := (NEW.raw_user_meta_data->>'role')::public.app_role;
  END IF;
  INSERT INTO public.profiles (user_id, name, role)
    VALUES (NEW.id, COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''), 'New member'), r);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, r);
  RETURN NEW;
END $$;

-- Role can be changed only until onboarding is finished.
CREATE FUNCTION public.set_my_role(new_role public.app_role) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.profiles SET role = new_role WHERE user_id = auth.uid() AND NOT onboarded;
  IF NOT FOUND THEN RAISE EXCEPTION 'Your account type is already set'; END IF;
  DELETE FROM public.user_roles WHERE user_id = auth.uid();
  INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), new_role);
END $$;

------------------------------------------------------------------------------
-- Teams: someone hires a manager, or a manager offers to run an account
------------------------------------------------------------------------------
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'manager' CHECK (role IN ('manager','editor','analyst')),
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','active')),
  initiated_by uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  note text CHECK (char_length(note) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, member_id),
  CHECK (owner_id <> member_id),
  CHECK (initiated_by IN (owner_id, member_id))
);
CREATE INDEX ON public.team_members (member_id);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.team_members FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.team_members TO authenticated;
CREATE POLICY "Both sides can view" ON public.team_members FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) IN (owner_id, member_id));
CREATE POLICY "Either side can propose" ON public.team_members FOR INSERT TO authenticated
  WITH CHECK (initiated_by = (SELECT auth.uid()) AND status = 'invited');
CREATE POLICY "Either side can end it" ON public.team_members FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) IN (owner_id, member_id));

-- area: content (read), content_write, money
--   manager = all, editor = content + content_write, analyst = content + money
CREATE FUNCTION private.can_access(owner uuid, area text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT owner = auth.uid() OR EXISTS (
    SELECT 1 FROM public.team_members t
    WHERE t.owner_id = owner AND t.member_id = auth.uid() AND t.status = 'active'
      AND (t.role = 'manager' OR area = 'content'
        OR (t.role = 'editor' AND area = 'content_write')
        OR (t.role = 'analyst' AND area = 'money')))
$$;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_access(uuid, text) TO authenticated;

-- Only the side that was asked can accept.
CREATE FUNCTION public.accept_team_invite(invite_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE t public.team_members;
BEGIN
  UPDATE public.team_members SET status = 'active'
    WHERE id = invite_id AND status = 'invited'
      AND auth.uid() IN (owner_id, member_id) AND initiated_by <> auth.uid()
    RETURNING * INTO t;
  IF NOT FOUND THEN RAISE EXCEPTION 'This invitation is not yours to accept'; END IF;
  INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at)
    SELECT t.initiated_by, 'team_accepted', p.name || ' accepted. You can now work together.', 'in_app', 'sent', now()
    FROM public.profiles p WHERE p.user_id = auth.uid();
END $$;

CREATE FUNCTION private.notify_team_invite() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at)
    SELECT CASE WHEN NEW.initiated_by = NEW.owner_id THEN NEW.member_id ELSE NEW.owner_id END,
      'team_invite',
      CASE WHEN NEW.initiated_by = NEW.owner_id
        THEN p.name || ' wants you on their team as ' || NEW.role || '.'
        ELSE p.name || ' offers to work on your accounts as ' || NEW.role || '.' END,
      'in_app', 'sent', now()
    FROM public.profiles p WHERE p.user_id = NEW.initiated_by;
  RETURN NEW;
END $$;
CREATE TRIGGER on_team_invite AFTER INSERT ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION private.notify_team_invite();

------------------------------------------------------------------------------
-- Connected social accounts
------------------------------------------------------------------------------
CREATE TABLE public.social_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN
    ('instagram','facebook','youtube','whatsapp','linkedin','x','tiktok','threads','snapchat','pinterest','other')),
  handle text NOT NULL CHECK (char_length(handle) BETWEEN 1 AND 120),
  url text CHECK (url IS NULL OR url ~* '^https?://'),
  followers integer NOT NULL DEFAULT 0 CHECK (followers >= 0),
  avg_views integer CHECK (avg_views >= 0),
  engagement_rate numeric(5,2) CHECK (engagement_rate BETWEEN 0 AND 100),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','api')),
  external_id text,
  sync_error text,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.social_accounts (user_id);
CREATE UNIQUE INDEX social_accounts_external ON public.social_accounts (user_id, platform, external_id);
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_accounts FROM anon, authenticated;
GRANT SELECT, DELETE ON public.social_accounts TO authenticated;
GRANT INSERT (id, user_id, platform, handle, url, followers, avg_views, engagement_rate) ON public.social_accounts TO authenticated;
GRANT UPDATE (handle, url, followers, avg_views, engagement_rate) ON public.social_accounts TO authenticated;
-- Reach is public so brands can compare creators. WhatsApp handles are phone numbers, so they are not.
CREATE POLICY "Reach is visible, WhatsApp is not" ON public.social_accounts FOR SELECT TO authenticated
  USING (platform <> 'whatsapp' OR private.can_access(user_id, 'content'));
CREATE POLICY "Add accounts" ON public.social_accounts FOR INSERT TO authenticated
  WITH CHECK (private.can_access(user_id, 'content_write') AND source = 'manual');
-- Numbers that came from a platform cannot be edited by hand.
CREATE POLICY "Edit manual accounts" ON public.social_accounts FOR UPDATE TO authenticated
  USING (private.can_access(user_id, 'content_write') AND source = 'manual');
CREATE POLICY "Owner removes accounts" ON public.social_accounts FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- OAuth tokens. In the private schema, so the API cannot reach them at all.
CREATE TABLE private.social_tokens (
  account_id uuid PRIMARY KEY REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  access_token text NOT NULL,
  refresh_token text,
  expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.social_tokens ENABLE ROW LEVEL SECURITY;
CREATE TABLE private.server_secret (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  sha256 text NOT NULL
);
ALTER TABLE private.server_secret ENABLE ROW LEVEL SECURITY;

-- One follower count per account per day, for growth charts.
CREATE TABLE public.account_snapshots (
  account_id uuid NOT NULL REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT current_date,
  followers integer NOT NULL,
  PRIMARY KEY (account_id, day)
);
CREATE INDEX ON public.account_snapshots (user_id, day);
ALTER TABLE public.account_snapshots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_snapshots FROM anon, authenticated;
GRANT SELECT ON public.account_snapshots TO authenticated;
CREATE POLICY "Team can view growth" ON public.account_snapshots FOR SELECT TO authenticated
  USING (private.can_access(user_id, 'content'));
CREATE FUNCTION private.snapshot_followers() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.account_snapshots (account_id, user_id, followers)
    VALUES (NEW.id, NEW.user_id, NEW.followers)
    ON CONFLICT (account_id, day) DO UPDATE SET followers = EXCLUDED.followers;
  RETURN NEW;
END $$;
CREATE TRIGGER snapshot_followers AFTER INSERT OR UPDATE ON public.social_accounts
  FOR EACH ROW EXECUTE FUNCTION private.snapshot_followers();

------------------------------------------------------------------------------
-- Content: ideas, drafts, scheduled and published posts with their numbers
------------------------------------------------------------------------------
CREATE TABLE public.content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  account_id uuid REFERENCES public.social_accounts(id) ON DELETE SET NULL,
  platform text NOT NULL,
  kind text NOT NULL DEFAULT 'post' CHECK (kind IN ('reel','short','video','post','story')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 300),
  caption text,
  url text CHECK (url IS NULL OR url ~* '^https?://'),
  thumbnail_url text,
  status text NOT NULL DEFAULT 'idea' CHECK (status IN ('idea','draft','scheduled','published')),
  scheduled_for timestamptz,
  published_at timestamptz,
  views integer NOT NULL DEFAULT 0 CHECK (views >= 0),
  likes integer NOT NULL DEFAULT 0 CHECK (likes >= 0),
  comments integer NOT NULL DEFAULT 0 CHECK (comments >= 0),
  shares integer NOT NULL DEFAULT 0 CHECK (shares >= 0),
  saves integer NOT NULL DEFAULT 0 CHECK (saves >= 0),
  watch_minutes integer CHECK (watch_minutes >= 0),
  revenue numeric(12,2) CHECK (revenue >= 0),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','api')),
  external_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.content_items (user_id, published_at DESC);
CREATE INDEX ON public.content_items (account_id);
CREATE UNIQUE INDEX content_items_external ON public.content_items (account_id, external_id);
CREATE TRIGGER update_content_updated_at BEFORE UPDATE ON public.content_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_items FROM anon;
CREATE POLICY "Team can view content" ON public.content_items FOR SELECT TO authenticated
  USING (private.can_access(user_id, 'content'));
CREATE POLICY "Team can add content" ON public.content_items FOR INSERT TO authenticated
  WITH CHECK (private.can_access(user_id, 'content_write') AND source = 'manual');
CREATE POLICY "Team can edit own entries" ON public.content_items FOR UPDATE TO authenticated
  USING (private.can_access(user_id, 'content_write') AND source = 'manual')
  WITH CHECK (private.can_access(user_id, 'content_write') AND source = 'manual');
CREATE POLICY "Team can delete content" ON public.content_items FOR DELETE TO authenticated
  USING (private.can_access(user_id, 'content_write'));

------------------------------------------------------------------------------
-- Messages
------------------------------------------------------------------------------
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  user_b uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  last_message text,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_a, user_b),
  CHECK (user_a < user_b)
);
CREATE INDEX ON public.conversations (user_b);
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.messages (conversation_id, created_at);
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.conversations, public.messages FROM anon, authenticated;
GRANT SELECT ON public.conversations, public.messages TO authenticated;
GRANT INSERT (id, conversation_id, sender_id, body) ON public.messages TO authenticated;
CREATE POLICY "Participants" ON public.conversations FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) IN (user_a, user_b));
CREATE POLICY "Participants read" ON public.messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id
    AND (SELECT auth.uid()) IN (c.user_a, c.user_b)));
CREATE POLICY "Participants write" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id AND (SELECT auth.uid()) IN (c.user_a, c.user_b)));

CREATE FUNCTION public.start_conversation(other uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE cid uuid; me uuid := auth.uid();
BEGIN
  IF me IS NULL OR other = me THEN RAISE EXCEPTION 'Pick someone else to message'; END IF;
  INSERT INTO public.conversations (user_a, user_b) VALUES (least(me, other), greatest(me, other))
    ON CONFLICT (user_a, user_b) DO UPDATE SET user_a = EXCLUDED.user_a RETURNING id INTO cid;
  RETURN cid;
END $$;
CREATE FUNCTION public.mark_conversation_read(conversation uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.messages m SET read_at = now() FROM public.conversations c
  WHERE c.id = conversation AND m.conversation_id = c.id AND auth.uid() IN (c.user_a, c.user_b)
    AND m.sender_id <> auth.uid() AND m.read_at IS NULL
$$;
CREATE FUNCTION private.touch_conversation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.conversations SET last_message = left(NEW.body, 140), last_message_at = NEW.created_at
    WHERE id = NEW.conversation_id;
  RETURN NEW;
END $$;
CREATE TRIGGER touch_conversation AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION private.touch_conversation();

------------------------------------------------------------------------------
-- Campaigns: applications, acceptance, pipeline
------------------------------------------------------------------------------
CREATE FUNCTION private.my_profile_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT id FROM public.profiles WHERE user_id = auth.uid()
$$;
GRANT EXECUTE ON FUNCTION private.my_profile_id() TO authenticated;

ALTER TABLE public.campaigns ADD CONSTRAINT campaign_budget_positive CHECK (total_budget >= 0);

CREATE TABLE public.campaign_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pitch text NOT NULL CHECK (char_length(pitch) BETWEEN 1 AND 3000),
  rate integer NOT NULL CHECK (rate >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, creator_id)
);
CREATE INDEX ON public.campaign_applications (creator_id);
ALTER TABLE public.campaign_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.campaign_applications FROM anon, authenticated;
GRANT SELECT, DELETE ON public.campaign_applications TO authenticated;
GRANT INSERT (id, campaign_id, creator_id, pitch, rate) ON public.campaign_applications TO authenticated;
CREATE POLICY "Applicant and brand can view" ON public.campaign_applications FOR SELECT TO authenticated
  USING (creator_id = private.my_profile_id()
    OR campaign_id IN (SELECT id FROM public.campaigns WHERE brand_id = private.my_profile_id()));
CREATE POLICY "Apply to open campaigns" ON public.campaign_applications FOR INSERT TO authenticated
  WITH CHECK (creator_id = private.my_profile_id()
    AND campaign_id IN (SELECT id FROM public.campaigns
      WHERE status = 'active' AND brand_id <> private.my_profile_id()));
CREATE POLICY "Withdraw a pending application" ON public.campaign_applications FOR DELETE TO authenticated
  USING (creator_id = private.my_profile_id() AND status = 'pending');

CREATE FUNCTION private.notify_application() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at)
    SELECT b.user_id, 'application', a.name || ' applied to "' || c.title || '".', 'in_app', 'sent', now()
    FROM public.campaigns c JOIN public.profiles b ON b.id = c.brand_id
      JOIN public.profiles a ON a.id = NEW.creator_id WHERE c.id = NEW.campaign_id;
  RETURN NEW;
END $$;
CREATE TRIGGER on_application AFTER INSERT ON public.campaign_applications
  FOR EACH ROW EXECUTE FUNCTION private.notify_application();

-- Either side moves a creator along the pipeline; nothing else on the row can change.
REVOKE ALL ON public.campaign_creators FROM anon, authenticated;
GRANT SELECT ON public.campaign_creators TO authenticated;
GRANT UPDATE (stage) ON public.campaign_creators TO authenticated;
CREATE POLICY "Brand or creator moves the stage" ON public.campaign_creators FOR UPDATE TO authenticated
  USING (creator_id = private.my_profile_id()
    OR campaign_id IN (SELECT id FROM public.campaigns WHERE brand_id = private.my_profile_id()));

------------------------------------------------------------------------------
-- Contracts and milestones: all changes go through functions that check who is asking
------------------------------------------------------------------------------
ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  ADD CONSTRAINT contracts_brand_fk FOREIGN KEY (brand_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  ADD CONSTRAINT contracts_creator_fk FOREIGN KEY (creator_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;
CREATE INDEX ON public.contracts (brand_id);
CREATE INDEX ON public.contracts (creator_id);
CREATE INDEX ON public.contracts (campaign_id);
CREATE INDEX ON public.milestones (contract_id);
ALTER TABLE public.milestones
  ADD COLUMN IF NOT EXISTS submission_url text CHECK (submission_url IS NULL OR submission_url ~* '^https?://'),
  ADD COLUMN IF NOT EXISTS feedback text;

DROP POLICY "Brands can create contracts" ON public.contracts;
DROP POLICY "Brands can update own contracts" ON public.contracts;
DROP POLICY "Users can view own contracts" ON public.contracts;
DROP POLICY "Brands can update milestones" ON public.milestones;
DROP POLICY "Brands can insert milestones" ON public.milestones;
DROP POLICY "Users can view milestones of own contracts" ON public.milestones;
REVOKE ALL ON public.contracts, public.milestones FROM anon, authenticated;
GRANT SELECT ON public.contracts, public.milestones TO authenticated;
CREATE POLICY "Parties and their managers can view" ON public.contracts FOR SELECT TO authenticated
  USING (private.can_access(brand_id, 'money') OR private.can_access(creator_id, 'money'));
CREATE POLICY "Visible with the contract" ON public.milestones FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = contract_id));

CREATE FUNCTION private.make_contract(brand uuid, creator uuid, c_title text, amount integer,
  terms text, due timestamptz, upfront integer, campaign uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE cid uuid; first_amount integer;
BEGIN
  IF brand IS NULL OR brand = creator THEN RAISE EXCEPTION 'Pick someone else for this contract'; END IF;
  IF amount IS NULL OR amount <= 0 THEN RAISE EXCEPTION 'Enter an amount above zero'; END IF;
  IF upfront NOT BETWEEN 0 AND 90 THEN RAISE EXCEPTION 'The first payment must be 0 to 90 percent'; END IF;
  INSERT INTO public.contracts (brand_id, creator_id, title, total_amount, guidelines, deadline, status, campaign_id)
    VALUES (brand, creator, c_title, amount, terms, due, 'draft', campaign) RETURNING id INTO cid;
  first_amount := round(amount * upfront / 100.0);
  IF upfront > 0 THEN
    INSERT INTO public.milestones (contract_id, title, percentage, amount) VALUES (cid, 'Script approved', upfront, first_amount);
  END IF;
  INSERT INTO public.milestones (contract_id, title, percentage, amount, due_date, created_at)
    VALUES (cid, 'Content live', 100 - upfront, amount - first_amount, due, now() + interval '1 second');
  RETURN cid;
END $$;

CREATE FUNCTION public.create_contract(creator uuid, title text, amount integer, terms text DEFAULT NULL,
  due timestamptz DEFAULT NULL, upfront integer DEFAULT 30) RETURNS uuid
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT private.make_contract(auth.uid(), creator, title, amount, terms, due, upfront, NULL)
$$;

CREATE FUNCTION public.decide_application(application uuid, accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE a public.campaign_applications; c public.campaigns; creator_user uuid;
BEGIN
  SELECT * INTO a FROM public.campaign_applications WHERE id = application AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This application was already decided'; END IF;
  SELECT * INTO c FROM public.campaigns WHERE id = a.campaign_id AND brand_id = private.my_profile_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'Only the campaign owner can decide'; END IF;
  SELECT user_id INTO creator_user FROM public.profiles WHERE id = a.creator_id;
  UPDATE public.campaign_applications SET status = CASE WHEN accept THEN 'accepted' ELSE 'declined' END WHERE id = a.id;
  IF accept THEN
    INSERT INTO public.campaign_creators (campaign_id, creator_id, payout) VALUES (c.id, a.creator_id, a.rate)
      ON CONFLICT (campaign_id, creator_id) DO NOTHING;
    IF a.rate > 0 THEN
      PERFORM private.make_contract(auth.uid(), creator_user, c.title, a.rate, c.guidelines, c.deadline, 30, c.id);
    END IF;
  ELSE
    INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at)
      VALUES (creator_user, 'application_declined', '"' || c.title || '" went with someone else this time.', 'in_app', 'sent', now());
  END IF;
END $$;

CREATE FUNCTION public.respond_contract(contract uuid, accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c public.contracts;
BEGIN
  UPDATE public.contracts SET status = CASE WHEN accept THEN 'active' ELSE 'cancelled' END
    WHERE id = contract AND status = 'draft'
      AND (creator_id = auth.uid() OR (NOT accept AND brand_id = auth.uid()))
    RETURNING * INTO c;
  IF NOT FOUND THEN RAISE EXCEPTION 'This offer is not open for you to answer'; END IF;
  INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at, contract_id)
    VALUES (CASE WHEN auth.uid() = c.creator_id THEN c.brand_id ELSE c.creator_id END, 'contract_update',
      CASE WHEN accept THEN '"' || c.title || '" was accepted. Work can start.'
        ELSE '"' || c.title || '" was turned down.' END, 'in_app', 'sent', now(), c.id);
END $$;

------------------------------------------------------------------------------
-- Revenue
------------------------------------------------------------------------------
CREATE TABLE public.revenue_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'brand_deal' CHECK (kind IN ('brand_deal','ads','affiliate','subscriptions','products','other')),
  platform text,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  received_on date NOT NULL DEFAULT current_date,
  note text CHECK (char_length(note) <= 500),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','contract','api')),
  milestone_id uuid UNIQUE REFERENCES public.milestones(id) ON DELETE SET NULL,
  account_id uuid REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, kind, received_on)
);
CREATE INDEX ON public.revenue_entries (user_id, received_on DESC);
ALTER TABLE public.revenue_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.revenue_entries FROM anon, authenticated;
GRANT SELECT, DELETE ON public.revenue_entries TO authenticated;
GRANT INSERT (id, user_id, kind, platform, amount, received_on, note) ON public.revenue_entries TO authenticated;
CREATE POLICY "Owner and finance roles can view" ON public.revenue_entries FOR SELECT TO authenticated
  USING (private.can_access(user_id, 'money'));
CREATE POLICY "Add income" ON public.revenue_entries FOR INSERT TO authenticated
  WITH CHECK (private.can_access(user_id, 'money') AND source = 'manual');
CREATE POLICY "Delete manual income" ON public.revenue_entries FOR DELETE TO authenticated
  USING (private.can_access(user_id, 'money') AND source = 'manual');

CREATE FUNCTION public.update_milestone(milestone uuid, action text, link text DEFAULT NULL, comment text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE m public.milestones; c public.contracts;
BEGIN
  SELECT * INTO m FROM public.milestones WHERE id = milestone FOR UPDATE;
  SELECT * INTO c FROM public.contracts WHERE id = m.contract_id AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'This contract is not active'; END IF;
  IF action = 'submit' AND m.status = 'pending' AND private.can_access(c.creator_id, 'money')
     AND private.can_access(c.creator_id, 'content_write') THEN
    IF link IS NULL THEN RAISE EXCEPTION 'Add a link to the work'; END IF;
    UPDATE public.milestones SET status = 'in_review', submission_url = link, feedback = NULL WHERE id = m.id;
  ELSIF action = 'request_changes' AND m.status = 'in_review' AND c.brand_id = auth.uid() THEN
    UPDATE public.milestones SET status = 'pending', feedback = comment WHERE id = m.id;
  ELSIF action = 'approve' AND m.status = 'in_review' AND c.brand_id = auth.uid() THEN
    UPDATE public.milestones SET status = 'approved' WHERE id = m.id;
  ELSIF action = 'mark_paid' AND m.status = 'approved' AND c.brand_id = auth.uid() THEN
    UPDATE public.milestones SET status = 'paid', paid_at = now() WHERE id = m.id;
    IF m.amount > 0 THEN
      INSERT INTO public.revenue_entries (user_id, kind, amount, note, source, milestone_id)
        VALUES (c.creator_id, 'brand_deal', m.amount, c.title || ': ' || m.title, 'contract', m.id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.milestones WHERE contract_id = c.id AND status <> 'paid') THEN
      UPDATE public.contracts SET status = 'completed' WHERE id = c.id;
    END IF;
  ELSE
    RAISE EXCEPTION 'That step is not available to you right now';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.notify_milestone_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.status <> OLD.status THEN
    INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at, contract_id)
    SELECT CASE WHEN NEW.status = 'in_review' THEN c.brand_id ELSE c.creator_id END,
      'milestone_' || NEW.status,
      CASE NEW.status
        WHEN 'approved' THEN '"' || NEW.title || '" was approved on "' || c.title || '".'
        WHEN 'paid' THEN '₹' || NEW.amount || ' for "' || NEW.title || '" was marked as paid. Check your account.'
        WHEN 'in_review' THEN '"' || NEW.title || '" on "' || c.title || '" is ready for your review.'
        ELSE 'Changes were requested on "' || NEW.title || '".' END,
      'in_app', 'sent', now(), NEW.contract_id
    FROM public.contracts c WHERE c.id = NEW.contract_id;
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.notify_contract_created() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at, contract_id)
    VALUES (NEW.creator_id, 'contract_offer', 'New contract offer: "' || NEW.title || '". Review and accept to start.',
      'in_app', 'sent', now(), NEW.id);
  RETURN NEW;
END $$;

------------------------------------------------------------------------------
-- Notifications: written only by the functions above; the reader can mark them read
------------------------------------------------------------------------------
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS read_at timestamptz;
CREATE INDEX ON public.notifications (recipient_id, created_at DESC);
CREATE INDEX ON public.notifications (contract_id);
DROP POLICY IF EXISTS "Users can insert notifications for own contracts" ON public.notifications;
REVOKE ALL ON public.notifications FROM anon, authenticated;
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
CREATE POLICY "Mark own as read" ON public.notifications FOR UPDATE TO authenticated
  USING (recipient_id = (SELECT auth.uid()));

------------------------------------------------------------------------------
-- AI use per person per day, so one account cannot spend everyone's credits
------------------------------------------------------------------------------
CREATE TABLE private.ai_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT current_date,
  requests integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
ALTER TABLE private.ai_usage ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.use_ai_credit() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE n integer; daily_limit constant integer := 25;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  INSERT INTO private.ai_usage AS u (user_id, requests) VALUES (auth.uid(), 1)
    ON CONFLICT (user_id, day) DO UPDATE SET requests = u.requests + 1 RETURNING requests INTO n;
  IF n > daily_limit THEN RAISE EXCEPTION 'AI_LIMIT'; END IF;
  RETURN daily_limit - n;
END $$;

------------------------------------------------------------------------------
-- Calls made by the Netlify functions. Each needs the server secret, whose
-- SHA-256 is stored in private.server_secret. The secret lives only on Netlify.
------------------------------------------------------------------------------
CREATE FUNCTION private.check_server(secret text) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF secret IS NULL OR NOT EXISTS (SELECT 1 FROM private.server_secret s
    WHERE s.sha256 = encode(sha256(convert_to(secret, 'UTF8')), 'hex')) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
END $$;

CREATE FUNCTION public.server_save_account(secret text, owner uuid, p_platform text, p_external_id text,
  p_handle text, p_url text, p_followers integer, p_access_token text, p_refresh_token text, p_expires_at timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE aid uuid;
BEGIN
  PERFORM private.check_server(secret);
  INSERT INTO public.social_accounts (user_id, platform, external_id, handle, url, followers, source)
    VALUES (owner, p_platform, p_external_id, p_handle, p_url, p_followers, 'api')
    ON CONFLICT (user_id, platform, external_id) DO UPDATE
      SET handle = EXCLUDED.handle, url = EXCLUDED.url, followers = EXCLUDED.followers, sync_error = NULL
    RETURNING id INTO aid;
  INSERT INTO private.social_tokens (account_id, access_token, refresh_token, expires_at)
    VALUES (aid, p_access_token, p_refresh_token, p_expires_at)
    ON CONFLICT (account_id) DO UPDATE SET access_token = EXCLUDED.access_token,
      refresh_token = COALESCE(EXCLUDED.refresh_token, private.social_tokens.refresh_token),
      expires_at = EXCLUDED.expires_at, updated_at = now();
  RETURN aid;
END $$;

-- owner = NULL returns every connected account, for the daily sync.
CREATE FUNCTION public.server_accounts(secret text, owner uuid DEFAULT NULL)
RETURNS TABLE (id uuid, user_id uuid, platform text, external_id text, access_token text, refresh_token text, expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM private.check_server(secret);
  RETURN QUERY SELECT a.id, a.user_id, a.platform, a.external_id, t.access_token, t.refresh_token, t.expires_at
    FROM public.social_accounts a JOIN private.social_tokens t ON t.account_id = a.id
    WHERE owner IS NULL OR a.user_id = owner ORDER BY a.last_synced_at NULLS FIRST;
END $$;

CREATE FUNCTION public.server_save_sync(secret text, account uuid, p_followers integer, p_items jsonb,
  p_revenue jsonb, p_access_token text, p_expires_at timestamptz, p_error text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE a public.social_accounts;
BEGIN
  PERFORM private.check_server(secret);
  SELECT * INTO a FROM public.social_accounts WHERE id = account;
  IF NOT FOUND THEN RETURN; END IF;
  IF p_access_token IS NOT NULL THEN
    UPDATE private.social_tokens SET access_token = p_access_token, expires_at = p_expires_at, updated_at = now()
      WHERE account_id = account;
  END IF;
  IF p_error IS NOT NULL THEN
    UPDATE public.social_accounts SET sync_error = left(p_error, 300) WHERE id = account;
    RETURN;
  END IF;
  INSERT INTO public.content_items (user_id, account_id, platform, source, status, external_id, kind, title, caption,
      url, thumbnail_url, published_at, views, likes, comments, shares, saves, watch_minutes, revenue)
    SELECT a.user_id, a.id, a.platform, 'api', 'published', i.external_id, i.kind, left(i.title, 300), i.caption, i.url,
      i.thumbnail_url, i.published_at, COALESCE(i.views,0), COALESCE(i.likes,0), COALESCE(i.comments,0),
      COALESCE(i.shares,0), COALESCE(i.saves,0), i.watch_minutes, i.revenue
    FROM jsonb_to_recordset(COALESCE(p_items, '[]')) AS i(external_id text, kind text, title text, caption text, url text,
      thumbnail_url text, published_at timestamptz, views integer, likes integer, comments integer, shares integer,
      saves integer, watch_minutes integer, revenue numeric)
    ON CONFLICT (account_id, external_id) DO UPDATE SET title = EXCLUDED.title, caption = EXCLUDED.caption,
      thumbnail_url = EXCLUDED.thumbnail_url, views = EXCLUDED.views, likes = EXCLUDED.likes, comments = EXCLUDED.comments,
      shares = EXCLUDED.shares, saves = EXCLUDED.saves, watch_minutes = EXCLUDED.watch_minutes, revenue = EXCLUDED.revenue;
  INSERT INTO public.revenue_entries (user_id, account_id, platform, kind, source, amount, received_on, note)
    SELECT a.user_id, a.id, a.platform, 'ads', 'api', r.amount, r.received_on, 'Ad revenue (estimated)'
    FROM jsonb_to_recordset(COALESCE(p_revenue, '[]')) AS r(amount numeric, received_on date) WHERE r.amount > 0
    ON CONFLICT (account_id, kind, received_on) DO UPDATE SET amount = EXCLUDED.amount;
  UPDATE public.social_accounts s SET followers = COALESCE(p_followers, s.followers), last_synced_at = now(), sync_error = NULL,
      avg_views = q.v, engagement_rate = q.e
    FROM (SELECT round(avg(c.views))::integer v,
        least(100, round(100.0 * sum(c.likes + c.comments + c.shares + c.saves) / NULLIF(sum(c.views), 0), 2)) e
      FROM (SELECT * FROM public.content_items WHERE account_id = account ORDER BY published_at DESC NULLS LAST LIMIT 30) c) q
    WHERE s.id = account;
END $$;

------------------------------------------------------------------------------
-- Who may call what. Functions are executable by everyone unless revoked.
------------------------------------------------------------------------------
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.can_access(uuid, text), private.my_profile_id() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user(), public.notify_milestone_change(), public.notify_contract_created()
  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_my_role(public.app_role), public.accept_team_invite(uuid), public.start_conversation(uuid),
  public.mark_conversation_read(uuid), public.create_contract(uuid, text, integer, text, timestamptz, integer),
  public.decide_application(uuid, boolean), public.respond_contract(uuid, boolean),
  public.update_milestone(uuid, text, text, text), public.use_ai_credit(), public.has_role(uuid, public.app_role)
  FROM PUBLIC, anon;

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
