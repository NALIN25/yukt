import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { subscribeToNotifications } from '@/lib/supabase-realtime';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface Notification {
  id: string;
  type: string;
  message: string;
  channel: string;
  status: string;
  contract_id: string | null;
  created_at: string;
  read?: boolean;
}

// Local mock notifications for demo when not authenticated
const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    type: 'milestone_approved',
    message: '🎉 GlowUp India approved your Script milestone! ₹15,000 unlocked.',
    channel: 'in_app',
    status: 'sent',
    contract_id: null,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    read: false,
  },
  {
    id: '2',
    type: 'campaign_invite',
    message: '📨 ChaiBrew Co invited you to "Chai Pe Charcha Ep 4" campaign.',
    channel: 'in_app',
    status: 'sent',
    contract_id: null,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    read: false,
  },
  {
    id: '3',
    type: 'deadline_reminder',
    message: '⏰ Deadline in 2 days: Sneaker Unboxing Reel for KickStreet.',
    channel: 'in_app',
    status: 'sent',
    contract_id: null,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    read: true,
  },
  {
    id: '4',
    type: 'payment_sent',
    message: '💸 ₹35,000 transferred to your UPI for "Desi Tech Review" go-live.',
    channel: 'in_app',
    status: 'sent',
    contract_id: null,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    read: true,
  },
  {
    id: '5',
    type: 'ai_suggestion',
    message: '🤖 Masala AI suggests trending hashtags for your upcoming reel!',
    channel: 'in_app',
    status: 'sent',
    contract_id: null,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    read: true,
  },
];

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const unread = notifications.filter(n => !n.read).length;
    setUnreadCount(unread);
  }, [notifications]);

  // Fetch real notifications from Supabase if logged in
  useEffect(() => {
    if (!user?.id) return;

    supabase
      .from('notifications')
      .select('*')
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (data && data.length > 0) {
          setNotifications(data.map(n => ({ ...n, read: n.status === 'read' })));
        }
      });

    const channel = subscribeToNotifications(user.id, (newNotif) => {
      setNotifications(prev => [{ ...newNotif, read: false }, ...prev]);
      toast(newNotif.message, { duration: 5000 });
    });

    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  // Add a new notification (for demo/AI-triggered events)
  const addNotification = useCallback((notif: Omit<Notification, 'id' | 'created_at' | 'read'>) => {
    const newN: Notification = {
      ...notif,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      read: false,
    };
    setNotifications(prev => [newN, ...prev]);
    toast(notif.message, { duration: 5000 });
  }, []);

  return { notifications, unreadCount, markAsRead, markAllRead, addNotification };
}
