import { supabase } from '@/integrations/supabase/client';

// Real-time subscription helpers
export function subscribeToNotifications(userId: string, callback: (notification: any) => void) {
  return supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${userId}` },
      (payload) => callback(payload.new)
    )
    .subscribe();
}

export function subscribeToCampaigns(callback: (campaign: any) => void) {
  return supabase
    .channel('campaigns-all')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'contracts' },
      (payload) => callback(payload)
    )
    .subscribe();
}

export function subscribeToMilestones(contractId: string, callback: (milestone: any) => void) {
  return supabase
    .channel(`milestones:${contractId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'milestones', filter: `contract_id=eq.${contractId}` },
      (payload) => callback(payload)
    )
    .subscribe();
}

// Send in-app notification to Supabase
export async function createNotification({
  recipientId,
  type,
  message,
  contractId,
  channel = 'in_app',
}: {
  recipientId: string;
  type: string;
  message: string;
  contractId?: string;
  channel?: string;
}) {
  const { data, error } = await supabase.from('notifications').insert({
    recipient_id: recipientId,
    type,
    message,
    channel,
    contract_id: contractId || null,
    status: 'sent',
    sent_at: new Date().toISOString(),
  });
  return { data, error };
}
