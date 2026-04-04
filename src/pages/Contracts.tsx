import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, IndianRupee, Clock, CheckCircle, Shield, Plus, ChevronDown, ChevronUp, Bell, Lock, Unlock, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { formatINR } from '@/lib/mock-data';
import { useNotifications } from '@/hooks/useNotifications';

interface Milestone { id: string; title: string; percentage: number; amount: number; status: 'pending' | 'in_review' | 'approved' | 'paid'; }
interface Contract { id: string; title: string; brand: string; creator: string; creatorAvatar: string; totalAmount: number; status: 'draft' | 'active' | 'completed'; escrowStatus: 'none' | 'escrowed' | 'partial' | 'released'; guidelines: string; milestones: Milestone[]; deadline: string; }

const CONTRACTS: Contract[] = [
  { id: '1', title: 'Summer Skincare Drop — Reel Series', brand: 'GlowUp India', creator: 'Priya Sharma', creatorAvatar: '👩🏽', totalAmount: 50000, status: 'active', escrowStatus: 'escrowed', guidelines: '• 30-60s vertical reel\n• Mention SPF50 product name 2x\n• Brand logo in first 3 seconds\n• Use trending audio\n• CTA: "Link in bio"', deadline: '2026-04-15', milestones: [{ id: 'm1', title: 'Script Approval', percentage: 30, amount: 15000, status: 'approved' }, { id: 'm2', title: 'Go Live', percentage: 70, amount: 35000, status: 'pending' }] },
  { id: '2', title: 'Chai Pe Charcha — Episode 3', brand: 'ChaiBrew Co', creator: 'Arjun Patel', creatorAvatar: '👨🏽', totalAmount: 80000, status: 'active', escrowStatus: 'partial', guidelines: '• 5-7 min YouTube video\n• Product placement in first 60s\n• Mention discount code CHAI20\n• Honest review format', deadline: '2026-04-30', milestones: [{ id: 'm3', title: 'Script Approval', percentage: 30, amount: 24000, status: 'paid' }, { id: 'm4', title: 'Go Live', percentage: 70, amount: 56000, status: 'in_review' }] },
  { id: '3', title: 'Sneaker Unboxing Reel', brand: 'KickStreet', creator: 'Zara Khan', creatorAvatar: '👩🏾', totalAmount: 30000, status: 'active', escrowStatus: 'escrowed', guidelines: '• Instagram Reel 15-30s\n• Unboxing style\n• Show brand tag clearly\n• Use #KickStreetIndia', deadline: '2026-05-01', milestones: [{ id: 'm5', title: 'Script Approval', percentage: 30, amount: 9000, status: 'pending' }, { id: 'm6', title: 'Go Live', percentage: 70, amount: 21000, status: 'pending' }] },
];

const msConfig = {
  pending: { label: 'Pending', chip: 'chip-warning', dot: 'bg-warning' },
  in_review: { label: 'In Review', chip: 'chip-teal', dot: 'bg-accent' },
  approved: { label: 'Approved ✓', chip: 'chip-success', dot: 'bg-success' },
  paid: { label: 'Paid 💸', chip: 'chip-primary', dot: 'bg-primary' },
};

const escrowConfig = {
  none: { label: 'No Escrow', icon: Lock, color: 'text-muted-foreground' },
  escrowed: { label: 'Funds in Escrow', icon: Shield, color: 'text-success' },
  partial: { label: 'Partial Released', icon: Unlock, color: 'text-warning' },
  released: { label: 'Fully Released', icon: Unlock, color: 'text-primary' },
};

function ContractCard({ contract }: { contract: Contract }) {
  const [expanded, setExpanded] = useState(false);
  const { addNotification } = useNotifications();
  const { profile } = useAuth();
  const isBrand = profile?.role === 'brand';
  const ec = escrowConfig[contract.escrowStatus];
  const EIcon = ec.icon;
  const paidAmount = contract.milestones.filter(m => m.status === 'paid').reduce((s, m) => s + m.amount, 0);
  const progress = Math.round((paidAmount / contract.totalAmount) * 100);
  const daysLeft = Math.ceil((new Date(contract.deadline).getTime() - Date.now()) / 86400000);

  const handleMilestoneAction = (ms: Milestone) => {
    if (ms.status === 'in_review' && isBrand) {
      addNotification({ type: 'milestone_approved', message: `💸 Milestone "${ms.title}" approved! ₹${ms.amount.toLocaleString('en-IN')} released to creator.`, channel: 'in_app', status: 'sent', contract_id: contract.id });
      toast.success('Milestone Approved!', { description: `₹${ms.amount.toLocaleString('en-IN')} released from escrow to creator.` });
    } else if (ms.status === 'pending' && !isBrand) {
      addNotification({ type: 'contract_update', message: `📤 Milestone "${ms.title}" submitted for review.`, channel: 'in_app', status: 'sent', contract_id: contract.id });
      toast.success('Submitted for review!', { description: 'Brand will be notified to approve.' });
    }
  };

  const handleNudge = () => {
    addNotification({ type: 'nudge_sent', message: `📲 Payment reminder sent to ${contract.brand} for "${contract.title}"`, channel: 'in_app', status: 'sent', contract_id: contract.id });
    toast.success('Reminder sent!');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card overflow-hidden">
      {/* Header */}
      <div className="p-4 md:p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-heading font-bold text-sm md:text-base truncate">{contract.title}</h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-xs text-muted-foreground">{contract.brand}</span>
              <span className="text-muted-foreground/40 text-xs">×</span>
              <span className="text-xs text-muted-foreground">{contract.creatorAvatar} {contract.creator}</span>
            </div>
          </div>
          <span className="chip-success flex-shrink-0">Active</span>
        </div>

        {/* Escrow & stats */}
        <div className="flex flex-wrap items-center gap-3 mb-4 text-xs">
          <div className={`flex items-center gap-1.5 ${ec.color}`}>
            <EIcon className="w-3.5 h-3.5" />
            <span className="font-medium">{ec.label}</span>
          </div>
          <span className="text-muted-foreground flex items-center gap-1"><IndianRupee className="w-3 h-3" />{formatINR(contract.totalAmount)} total</span>
          <span className={`flex items-center gap-1 ${daysLeft <= 3 ? 'text-warning' : 'text-muted-foreground'}`}>
            <Clock className="w-3 h-3" />{daysLeft}d left
          </span>
        </div>

        {/* Progress */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>Payment progress</span>
            <span>{formatINR(paidAmount)} / {formatINR(contract.totalAmount)}</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>
      </div>

      {/* Milestones */}
      <div className="px-4 md:px-5 pb-4 space-y-2">
        {contract.milestones.map((ms) => {
          const cfg = msConfig[ms.status];
          const canAct = (ms.status === 'in_review' && isBrand) || (ms.status === 'pending' && !isBrand);
          return (
            <div key={ms.id} className={`flex items-center gap-3 p-3 rounded-xl border ${ms.status === 'paid' ? 'border-success/20 bg-success/5' : ms.status === 'approved' ? 'border-primary/20 bg-primary/5' : 'border-border/40 bg-secondary/20'}`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dot}`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold">{ms.title}</p>
                <p className="text-[11px] text-muted-foreground">{ms.percentage}% · {formatINR(ms.amount)}</p>
              </div>
              <span className={cfg.chip}>{cfg.label}</span>
              {canAct && (
                <button onClick={() => handleMilestoneAction(ms)} className="text-[11px] font-semibold text-primary hover:underline flex-shrink-0">
                  {isBrand ? 'Approve' : 'Submit'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Expand */}
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-center gap-2 py-2.5 border-t border-border/40 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/20 transition-colors">
        {expanded ? <><ChevronUp className="w-3.5 h-3.5" />Hide guidelines</> : <><ChevronDown className="w-3.5 h-3.5" />View guidelines & actions</>}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="px-4 md:px-5 pb-4 pt-3 space-y-4 border-t border-border/40">
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Content Guidelines</p>
                <pre className="text-xs text-foreground leading-relaxed whitespace-pre-wrap font-body">{contract.guidelines}</pre>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" variant="outline" className="text-xs border-border/50 gap-1.5" onClick={handleNudge}>
                  <Bell className="w-3 h-3" />Send Reminder
                </Button>
                <Button size="sm" variant="outline" className="text-xs border-border/50 gap-1.5" onClick={() => toast.info('Contract PDF export coming soon!')}>
                  <FileText className="w-3 h-3" />Export PDF
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Contracts() {
  const { profile } = useAuth();
  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'hsl(var(--accent) / 0.15)', border: '1px solid hsl(var(--accent) / 0.3)' }}>
              <FileText className="w-5 h-5 text-accent" />
            </div>
            <h1 className="font-heading text-2xl md:text-3xl font-bold">Contracts</h1>
          </div>
          <p className="text-muted-foreground text-sm mt-1">Milestone-based agreements with escrow protection.</p>
        </div>
        {profile?.role === 'brand' && (
          <Button className="gap-2 font-semibold text-sm self-start flex-shrink-0" style={{ background: 'var(--gradient-aurora)', color: 'white' }} onClick={() => toast.info('Contract creation coming soon!')}>
            <Plus className="w-4 h-4" />New Contract
          </Button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Active', value: '3', color: 'text-primary' },
          { label: 'In Escrow', value: '₹1,60,000', color: 'text-success' },
          { label: 'Paid Out', value: '₹24,000', color: 'text-accent' },
        ].map(s => (
          <div key={s.label} className="glass-card p-3 text-center">
            <p className={`font-heading font-bold text-base md:text-lg ${s.color}`}>{s.value}</p>
            <p className="text-[11px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {CONTRACTS.map(c => <ContractCard key={c.id} contract={c} />)}
      </div>
    </div>
  );
}
