-- Campaigns table (for real-time pipeline)
CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  niche text,
  total_budget integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','completed','cancelled')),
  deadline timestamp with time zone,
  content_format text,
  tone text,
  guidelines text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Campaign creators junction
CREATE TABLE IF NOT EXISTS public.campaign_creators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stage text NOT NULL DEFAULT 'scripting' CHECK (stage IN ('scripting','editing','review','live')),
  payout integer NOT NULL DEFAULT 0,
  joined_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(campaign_id, creator_id)
);

-- Enable RLS
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_creators ENABLE ROW LEVEL SECURITY;

-- Campaigns RLS
CREATE POLICY "Brands can manage their campaigns" ON public.campaigns
  FOR ALL TO authenticated USING (brand_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "Creators can view active campaigns" ON public.campaigns
  FOR SELECT TO authenticated USING (status IN ('active','completed'));

-- Campaign creators RLS
CREATE POLICY "Users can view their campaign_creators" ON public.campaign_creators
  FOR SELECT TO authenticated
  USING (creator_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
    OR campaign_id IN (SELECT id FROM public.campaigns WHERE brand_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())));

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaigns;
ALTER PUBLICATION supabase_realtime ADD TABLE public.milestones;

-- Timestamp triggers
CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-notify on milestone status change
CREATE OR REPLACE FUNCTION public.notify_milestone_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status != OLD.status THEN
    -- Notify the relevant party
    INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at, contract_id)
    SELECT 
      CASE 
        WHEN NEW.status IN ('approved','paid') THEN c.creator_id
        WHEN NEW.status = 'in_review' THEN c.brand_id
        ELSE c.creator_id
      END,
      'milestone_' || NEW.status,
      CASE
        WHEN NEW.status = 'approved' THEN '✅ Milestone "' || NEW.title || '" approved! Payment will be released soon.'
        WHEN NEW.status = 'paid' THEN '💸 Payment of ₹' || NEW.amount || ' released for "' || NEW.title || '"!'
        WHEN NEW.status = 'in_review' THEN '👀 Milestone "' || NEW.title || '" submitted for your review.'
        ELSE 'Milestone status updated: ' || NEW.title
      END,
      'in_app',
      'sent',
      now(),
      NEW.contract_id
    FROM public.contracts c WHERE c.id = NEW.contract_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_milestone_status_change
  AFTER UPDATE OF status ON public.milestones
  FOR EACH ROW EXECUTE FUNCTION public.notify_milestone_change();

-- Auto-notify on contract creation
CREATE OR REPLACE FUNCTION public.notify_contract_created()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.notifications (recipient_id, type, message, channel, status, sent_at, contract_id)
  VALUES (
    NEW.creator_id,
    'campaign_invite',
    '📨 New contract offer: "' || NEW.title || '". Review and accept to get started!',
    'in_app', 'sent', now(), NEW.id
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_contract_created
  AFTER INSERT ON public.contracts
  FOR EACH ROW EXECUTE FUNCTION public.notify_contract_created();
