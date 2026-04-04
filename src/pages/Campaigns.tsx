import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Filter, Clock, IndianRupee, ChevronRight, Zap, Users } from 'lucide-react';
import { mockCampaigns, formatINR } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/hooks/useNotifications';
import { toast } from 'sonner';

const stages = ['scripting', 'editing', 'live'] as const;
const stageConfig = {
  scripting: { label: '📝 Scripting', bg: 'bg-primary/5 border-primary/20', dot: 'bg-primary', chip: 'chip-primary' },
  editing: { label: '✂️ Editing', bg: 'bg-warning/5 border-warning/20', dot: 'bg-warning', chip: 'chip-warning' },
  live: { label: '🚀 Live', bg: 'bg-success/5 border-success/20', dot: 'bg-success', chip: 'chip-success' },
};

export default function Campaigns() {
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const { addNotification } = useNotifications();

  const filtered = mockCampaigns.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.brandName.toLowerCase().includes(search.toLowerCase())
  );

  const handleNudge = (creatorName: string, campaignTitle: string) => {
    addNotification({
      type: 'nudge_sent',
      message: `📲 WhatsApp nudge sent to ${creatorName} for "${campaignTitle}"`,
      channel: 'in_app',
      status: 'sent',
      contract_id: null,
    });
    toast.success(`Nudge sent to ${creatorName}!`, {
      description: `"Bhai, deadline aane wali hai — jaldi bhej de! 🙏"`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl font-bold">Campaign Pipeline</h1>
          <p className="text-muted-foreground text-sm mt-1">Track creators across every stage in real-time.</p>
        </div>
        <Button className="gap-2 font-semibold text-sm self-start sm:self-auto" style={{ background: 'var(--gradient-aurora)', color: 'white' }}>
          <Plus className="w-4 h-4" />
          New Campaign
        </Button>
      </div>

      {/* Search + view toggle */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search campaigns..."
            className="pl-9 bg-secondary/40 border-border/50 focus:border-primary/40"
          />
        </div>
        <div className="flex rounded-xl border border-border/50 overflow-hidden">
          {(['kanban', 'list'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-2 text-xs font-medium capitalize transition-colors ${
                view === v ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Campaigns */}
      {filtered.map((campaign) => (
        <div key={campaign.id} className="glass-card p-5 space-y-4">
          {/* Campaign header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="font-heading font-bold text-base md:text-lg">{campaign.title}</h2>
                <span className="chip-success">Active</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{campaign.brandName}</span>
                <span className="flex items-center gap-1"><IndianRupee className="w-3 h-3" />{formatINR(campaign.totalBudget)}</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Due {campaign.deadline}</span>
              </div>
            </div>
            <Button variant="outline" size="sm" className="text-xs border-border/50 flex-shrink-0" onClick={() => toast.info('Campaign details coming soon!')}>
              Details
            </Button>
          </div>

          {/* Kanban columns */}
          {view === 'kanban' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {stages.map(stage => {
                const cfg = stageConfig[stage];
                const creators = campaign.creators.filter(c => c.stage === stage);
                return (
                  <div key={stage} className={`rounded-xl border p-3 ${cfg.bg}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xs font-semibold">{cfg.label}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'hsl(var(--secondary))' }}>{creators.length}</span>
                    </div>
                    <div className="space-y-2">
                      {creators.map((creator, i) => (
                        <motion.div
                          key={creator.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.05 }}
                          className="glass-card p-3 group"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl flex-shrink-0">{creator.avatar}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium truncate">{creator.name}</p>
                              <p className="text-[10px] text-muted-foreground">{formatINR(creator.payout)}</p>
                            </div>
                          </div>
                          {stage !== 'live' && (
                            <button
                              onClick={() => handleNudge(creator.name, campaign.title)}
                              className="mt-2 w-full text-[10px] font-medium text-muted-foreground hover:text-primary py-1 rounded-lg hover:bg-primary/10 transition-colors opacity-0 group-hover:opacity-100"
                            >
                              📲 Nudge
                            </button>
                          )}
                        </motion.div>
                      ))}
                      {creators.length === 0 && (
                        <div className="text-[10px] text-muted-foreground text-center py-6 rounded-lg border border-dashed border-border/50">
                          No creators yet
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* List view */}
          {view === 'list' && (
            <div className="space-y-2">
              {campaign.creators.map((creator) => {
                const stage = creator.stage as keyof typeof stageConfig;
                const cfg = stageConfig[stage] || stageConfig.scripting;
                return (
                  <div key={creator.id} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30 border border-border/40">
                    <span className="text-xl">{creator.avatar}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{creator.name}</p>
                    </div>
                    <span className={cfg.chip}>{cfg.label}</span>
                    <span className="text-sm font-semibold text-muted-foreground">{formatINR(creator.payout)}</span>
                    <button onClick={() => handleNudge(creator.name, campaign.title)} className="text-xs text-primary hover:underline">Nudge</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
