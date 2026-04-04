
-- Fix overly permissive notification insert policy
DROP POLICY "System can insert notifications" ON public.notifications;
CREATE POLICY "Users can insert notifications for own contracts" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (
    recipient_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.contracts c 
      WHERE c.id = contract_id 
      AND (c.brand_id = auth.uid() OR c.creator_id = auth.uid())
    )
  );
