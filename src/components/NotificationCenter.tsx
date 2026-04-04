import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCheck, X, Sparkles, IndianRupee, Clock, Mail, Megaphone, Bot } from 'lucide-react';
import { useNotifications, type Notification } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';

const typeConfig: Record<string, { icon: React.ReactNode; color: string }> = {
  milestone_approved: { icon: <IndianRupee className="w-3.5 h-3.5" />, color: 'text-success' },
  payment_sent: { icon: <IndianRupee className="w-3.5 h-3.5" />, color: 'text-success' },
  campaign_invite: { icon: <Megaphone className="w-3.5 h-3.5" />, color: 'text-primary' },
  deadline_reminder: { icon: <Clock className="w-3.5 h-3.5" />, color: 'text-warning' },
  ai_suggestion: { icon: <Bot className="w-3.5 h-3.5" />, color: 'text-accent' },
  contract_update: { icon: <Mail className="w-3.5 h-3.5" />, color: 'text-primary' },
  default: { icon: <Sparkles className="w-3.5 h-3.5" />, color: 'text-muted-foreground' },
};

function NotifItem({ notif, onRead }: { notif: Notification; onRead: (id: string) => void }) {
  const cfg = typeConfig[notif.type] || typeConfig.default;
  const time = (() => {
    try { return formatDistanceToNow(new Date(notif.created_at), { addSuffix: true }); }
    catch { return 'just now'; }
  })();

  return (
    <motion.div
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      className={`relative flex gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-secondary/40 ${!notif.read ? 'bg-primary/5' : ''}`}
      onClick={() => onRead(notif.id)}
    >
      {!notif.read && <span className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary" />}
      <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-secondary ${cfg.color}`}>
        {cfg.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs leading-relaxed ${notif.read ? 'text-muted-foreground' : 'text-foreground'}`}>
          {notif.message}
        </p>
        <p className="text-[10px] text-muted-foreground/60 mt-0.5">{time}</p>
      </div>
    </motion.div>
  );
}

export default function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-xl hover:bg-secondary transition-colors"
      >
        <Bell className="w-5 h-5 text-muted-foreground hover:text-foreground transition-colors" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="notif-badge"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-80 glass-card overflow-hidden z-50 shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-primary" />
                <span className="font-heading font-semibold text-sm">Notifications</span>
                {unreadCount > 0 && (
                  <span className="chip-primary text-[10px] px-1.5 py-0.5">{unreadCount} new</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    title="Mark all read"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-border/30">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-muted-foreground text-xs">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>All caught up! 🎉</p>
                </div>
              ) : (
                notifications.map(n => (
                  <NotifItem key={n.id} notif={n} onRead={markAsRead} />
                ))
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-border/50 bg-secondary/20">
              <p className="text-[10px] text-muted-foreground/60 text-center">
                Real-time via Supabase • WhatsApp & Email alerts enabled
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
