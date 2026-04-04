import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Wallet, TrendingUp, FolderKanban, Star, Zap, ArrowRight, Bell, Sparkles, Bot, Clock, CheckCircle, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';
import { mockWallet, mockTasks, formatINR } from '@/lib/mock-data';
import VibeScoreRing from '@/components/VibeScoreRing';
import { Button } from '@/components/ui/button';

const stageConfig = {
  scripting: { label: 'Scripting', color: 'chip-primary', dot: 'bg-primary' },
  editing: { label: 'Editing', color: 'chip-warning', dot: 'bg-warning' },
  review: { label: 'In Review', color: 'chip-teal', dot: 'bg-accent' },
  live: { label: 'Live 🚀', color: 'chip-success', dot: 'bg-success' },
};

function StatCard({ label, value, icon: Icon, trend, color }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 md:p-5 space-y-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground font-medium">{label}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color || 'bg-secondary'}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <p className="font-heading text-xl md:text-2xl font-bold">{value}</p>
        {trend && <p className="text-xs text-muted-foreground mt-0.5">{trend}</p>}
      </div>
    </motion.div>
  );
}

function AIInsightCard() {
  const [insight, setInsight] = useState(0);
  const insights = [
    { emoji: '📈', text: 'Your Reels get 3x more views on Friday evenings. Schedule your next drop for 7pm!', color: 'border-primary/20 bg-primary/5' },
    { emoji: '🎯', text: 'Brand fit score up 12% this week. GlowUp India looks like a great match for your next collab.', color: 'border-accent/20 bg-accent/5' },
    { emoji: '💡', text: 'Add "link in bio" CTA to your scripts — brands see 40% better conversion.', color: 'border-warning/20 bg-warning/5' },
  ];

  useEffect(() => {
    const t = setInterval(() => setInsight(i => (i + 1) % insights.length), 5000);
    return () => clearInterval(t);
  }, []);

  const current = insights[insight];
  return (
    <motion.div key={insight} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className={`glass-card p-4 border ${current.color}`}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 text-base">{current.emoji}</div>
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <Bot className="w-3 h-3 text-primary" />
            <span className="text-[10px] font-semibold text-primary uppercase tracking-wide">AI Insight</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{current.text}</p>
        </div>
      </div>
      <div className="flex gap-1 mt-3">
        {insights.map((_, i) => (
          <div key={i} className={`h-1 rounded-full transition-all duration-300 ${i === insight ? 'w-4 bg-primary' : 'w-1.5 bg-border'}`} />
        ))}
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const { profile } = useAuth();
  const { notifications, unreadCount } = useNotifications();
  const displayName = profile?.name?.split(' ')[0] || 'Creator';
  const isBrand = profile?.role === 'brand';

  const engagementRate = 85;
  const consistency = 90;
  const brandAlignment = 88;
  const vibeScore = Math.round(engagementRate * 0.4 + consistency * 0.3 + brandAlignment * 0.3);

  const activeTasks = mockTasks.filter(t => t.stage !== 'live').slice(0, 3);
  const recentNotifs = notifications.filter(n => !n.read).slice(0, 3);

  return (
    <div className="space-y-6 md:space-y-7">
      {/* Greeting */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-heading text-2xl md:text-3xl font-bold">
          Namaste, {displayName}! <span className="wave">👋</span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {isBrand ? 'Your campaign dashboard is live.' : "Here's your creator dashboard for today."}
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Earned" value={formatINR(mockWallet.earned)} icon={Wallet} trend="+₹25K this month" color="bg-success/15 text-success" />
        <StatCard label="Pending" value={formatINR(mockWallet.pending)} icon={TrendingUp} trend="In escrow" color="bg-warning/15 text-warning" />
        <StatCard label="Projects" value={String(mockWallet.totalProjects)} icon={FolderKanban} trend="3 active" color="bg-primary/15 text-primary" />
        <StatCard label="Vibe Score" value={`${vibeScore}/100`} icon={Star} trend="Top 12%" color="bg-accent/15 text-accent" />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Vibe Score */}
        <div className="glass-card p-5 flex flex-col items-center">
          <div className="flex items-center justify-between w-full mb-4">
            <span className="font-heading font-semibold text-sm">Vibe Score</span>
            <span className="chip-teal">Top 12%</span>
          </div>
          <VibeScoreRing score={vibeScore} size={130} />
          <div className="mt-4 grid grid-cols-3 gap-3 text-center w-full">
            {[
              { label: 'Engagement', val: engagementRate, w: '0.4' },
              { label: 'Consistency', val: consistency, w: '0.3' },
              { label: 'Brand Fit', val: brandAlignment, w: '0.3' },
            ].map(m => (
              <div key={m.label} className="rounded-lg p-2" style={{ background: 'hsl(var(--muted))' }}>
                <p className="text-[10px] text-muted-foreground">{m.label}</p>
                <p className="font-heading font-bold text-sm text-foreground">{m.val}%</p>
                <p className="text-[10px] text-muted-foreground">×{m.w}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Active Tasks */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-heading font-semibold text-sm">Active Tasks</span>
            <Link to="/dashboard/campaigns" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {activeTasks.map((task, i) => {
              const cfg = stageConfig[task.stage] || stageConfig.scripting;
              const daysLeft = Math.ceil((new Date(task.deadline).getTime() - Date.now()) / 86400000);
              const isUrgent = daysLeft <= 2;
              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-colors hover:border-primary/20 ${isUrgent ? 'border-warning/30 bg-warning/5' : 'border-border/40 bg-secondary/30'}`}
                >
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{task.campaignTitle}</p>
                    <p className="text-[10px] text-muted-foreground">{task.brandName} · {formatINR(task.payout)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={cfg.color}>{cfg.label}</span>
                    <span className={`text-[10px] flex items-center gap-0.5 ${isUrgent ? 'text-warning' : 'text-muted-foreground'}`}>
                      <Clock className="w-2.5 h-2.5" />{daysLeft}d
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions + Notifications */}
        <div className="space-y-4">
          <AIInsightCard />
          
          {/* Quick Actions */}
          <div className="glass-card p-4 space-y-2">
            <span className="font-heading font-semibold text-sm block mb-3">Quick Actions</span>
            {[
              { label: 'Generate AI Brief', icon: Sparkles, to: '/dashboard/ai-brief', color: 'text-primary' },
              { label: 'Masala AI — Remix Script', icon: Flame, to: '/dashboard/masala-ai', color: 'text-warning' },
              { label: 'Submit for Approval', icon: CheckCircle, to: '/dashboard/approvals', color: 'text-success' },
            ].map(a => (
              <Link key={a.to} to={a.to}>
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/40 hover:border-primary/25 hover:bg-primary/5 transition-all group cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <a.icon className={`w-4 h-4 ${a.color}`} />
                    <span className="text-xs font-medium">{a.label}</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </Link>
            ))}
          </div>

          {/* Recent Notifications preview */}
          {recentNotifs.length > 0 && (
            <div className="glass-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Bell className="w-3.5 h-3.5 text-primary" />
                <span className="font-heading font-semibold text-sm">New Alerts</span>
                <span className="chip-primary text-[10px]">{unreadCount}</span>
              </div>
              <div className="space-y-2">
                {recentNotifs.map(n => (
                  <div key={n.id} className="text-xs text-muted-foreground truncate p-2 rounded-lg bg-secondary/30">
                    {n.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
