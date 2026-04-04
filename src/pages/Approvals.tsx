import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, CheckCircle, AlertTriangle, Bot, Send, Loader2, RefreshCw, Bell, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useNotifications } from '@/hooks/useNotifications';

interface CheckItem { label: string; status: 'pass' | 'fail' | 'warn'; note?: string; }
interface CheckResult { score: number; passed: boolean; checks: CheckItem[]; }

const PENDING_SUBMISSIONS = [
  { id: '1', creator: 'Priya Sharma', avatar: '👩🏽', campaign: 'Summer Skincare Drop', submitted: '2h ago', url: 'https://instagram.com/reel/abc123', status: 'pending' },
  { id: '2', creator: 'Arjun Patel', avatar: '👨🏽', campaign: 'Chai Pe Charcha Ep 3', submitted: '5h ago', url: 'https://youtube.com/shorts/xyz789', status: 'pending' },
];

export default function Approvals() {
  const [videoUrl, setVideoUrl] = useState('');
  const [keywords, setKeywords] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const { addNotification } = useNotifications();

  const runCheck = async (url: string, kw: string) => {
    setChecking(true);
    setResult(null);
    await new Promise(r => setTimeout(r, 2000));

    const kwList = kw.split(',').map(k => k.trim()).filter(Boolean);
    const checks: CheckItem[] = [
      { label: 'Brand Logo Visible (first 3s)', status: Math.random() > 0.35 ? 'pass' : 'fail', note: 'Logo must appear within first 3 seconds' },
      { label: 'CTA Present', status: Math.random() > 0.25 ? 'pass' : 'warn', note: '"Link in bio" or promo code detected' },
      { label: 'Audio Quality (>-20dB)', status: 'pass', note: 'Audio levels within acceptable range' },
      { label: 'Video Length (15–60s)', status: Math.random() > 0.4 ? 'pass' : 'warn', note: 'Optimal length for Instagram Reels' },
      { label: 'No Competitor Brands', status: Math.random() > 0.15 ? 'pass' : 'fail', note: 'Competitor brand scan' },
      { label: 'Caption Compliance', status: Math.random() > 0.3 ? 'pass' : 'warn', note: 'Paid partnership disclosure check' },
      ...kwList.map(kw => ({
        label: `Keyword: "${kw}"`,
        status: (Math.random() > 0.45 ? 'pass' : 'fail') as 'pass' | 'fail',
        note: `Mention of "${kw}" in audio/caption`,
      })),
    ];

    const passed = checks.filter(c => c.status === 'pass').length;
    const score = Math.round((passed / checks.length) * 100);
    const allGood = checks.every(c => c.status !== 'fail');

    setResult({ score, passed: allGood, checks });
    setChecking(false);

    if (allGood) {
      addNotification({ type: 'milestone_approved', message: '✅ Content passed AI compliance check! Ready to approve.', channel: 'in_app', status: 'sent', contract_id: null });
    } else {
      addNotification({ type: 'deadline_reminder', message: '⚠️ Content has compliance issues. Creator notified automatically.', channel: 'in_app', status: 'sent', contract_id: null });
    }
  };

  const handleCheck = () => {
    if (!videoUrl.trim()) { toast.error('Paste a video URL first!'); return; }
    runCheck(videoUrl, keywords);
  };

  const handleNudge = (creator: string, campaign: string) => {
    addNotification({ type: 'nudge_sent', message: `📲 WhatsApp nudge sent to ${creator} for "${campaign}"`, channel: 'in_app', status: 'sent', contract_id: null });
    toast.success(`Nudge sent to ${creator}!`, { description: '"Bhai, submission deadline aane wali hai! 🙏"' });
  };

  const handleApprove = (creator: string) => {
    addNotification({ type: 'milestone_approved', message: `🎉 Content approved for ${creator}! Milestone payout unlocked.`, channel: 'in_app', status: 'sent', contract_id: null });
    toast.success('Content Approved!', { description: `${creator} will be notified and payout triggered.` });
  };

  const statusIcon = {
    pass: <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />,
    fail: <X className="w-4 h-4 text-destructive flex-shrink-0" />,
    warn: <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />,
  };

  const statusColor = { pass: 'border-success/20 bg-success/5', fail: 'border-destructive/20 bg-destructive/5', warn: 'border-warning/20 bg-warning/5' };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'hsl(var(--success) / 0.15)', border: '1px solid hsl(var(--success) / 0.3)' }}>
            <ShieldCheck className="w-5 h-5 text-success" />
          </div>
          <h1 className="font-heading text-2xl md:text-3xl font-bold">Approvals</h1>
        </div>
        <p className="text-muted-foreground text-sm mt-1">AI-powered content compliance check. Auto-notify creators on results.</p>
      </div>

      {/* Pending Submissions */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-warning" />
          <span className="font-heading font-semibold text-sm">Pending Review</span>
          <span className="chip-warning">{PENDING_SUBMISSIONS.length}</span>
        </div>
        <div className="space-y-3">
          {PENDING_SUBMISSIONS.map(sub => (
            <div key={sub.id} className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${selected === sub.id ? 'border-primary/40 bg-primary/5' : 'border-border/40 bg-secondary/30'}`}>
              <span className="text-2xl flex-shrink-0">{sub.avatar}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{sub.creator}</p>
                <p className="text-xs text-muted-foreground truncate">{sub.campaign} · {sub.submitted}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => { setVideoUrl(sub.url); setSelected(sub.id); }} className="text-xs text-primary hover:underline font-medium">Check</button>
                <button onClick={() => handleNudge(sub.creator, sub.campaign)} className="text-xs text-muted-foreground hover:text-warning transition-colors">📲 Nudge</button>
                <button onClick={() => handleApprove(sub.creator)} className="text-xs text-muted-foreground hover:text-success transition-colors">✅ Approve</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Checker */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-primary" />
          <span className="font-heading font-semibold text-sm">AI Content Checker</span>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Video / Reel URL</label>
            <Input value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="https://instagram.com/reel/... or YouTube URL" className="bg-secondary/40 border-border/50 focus:border-primary/40" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Required Keywords (comma separated)</label>
            <Input value={keywords} onChange={e => setKeywords(e.target.value)} placeholder="e.g. SPF50, GlowUp, link in bio" className="bg-secondary/40 border-border/50 focus:border-primary/40" />
          </div>
        </div>

        <div className="flex gap-3">
          <Button onClick={handleCheck} disabled={checking} className="gap-2 font-semibold flex-1" style={{ background: checking ? undefined : 'var(--gradient-aurora)', color: 'white' }}>
            {checking ? <><Loader2 className="w-4 h-4 animate-spin" />Scanning content...</> : <><Bot className="w-4 h-4" />Run AI Check</>}
          </Button>
          {result && (
            <button onClick={() => setResult(null)} className="p-2.5 rounded-xl border border-border/50 hover:bg-secondary text-muted-foreground">
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              {/* Score */}
              <div className={`p-4 rounded-xl border flex items-center gap-4 ${result.passed ? 'border-success/30 bg-success/8' : 'border-destructive/30 bg-destructive/8'}`}>
                <div className={`w-14 h-14 rounded-full border-4 flex items-center justify-center flex-shrink-0 ${result.passed ? 'border-success/50' : 'border-destructive/50'}`}>
                  <span className="font-heading font-bold text-base">{result.score}%</span>
                </div>
                <div>
                  <p className={`font-heading font-bold text-base ${result.passed ? 'text-success' : 'text-destructive'}`}>
                    {result.passed ? '✅ Compliance Passed' : '❌ Issues Found'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {result.passed ? 'Content is brand-safe and ready to approve.' : 'Creator has been auto-notified about the issues.'}
                  </p>
                </div>
              </div>

              {/* Checks */}
              <div className="space-y-2">
                {result.checks.map((check, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    className={`flex items-center gap-3 p-3 rounded-xl border ${statusColor[check.status]}`}>
                    {statusIcon[check.status]}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium">{check.label}</p>
                      {check.note && <p className="text-[10px] text-muted-foreground">{check.note}</p>}
                    </div>
                    <span className={`text-[10px] font-semibold uppercase ${check.status === 'pass' ? 'text-success' : check.status === 'fail' ? 'text-destructive' : 'text-warning'}`}>
                      {check.status}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Actions */}
              {result.passed ? (
                <Button onClick={() => handleApprove('Creator')} className="w-full gap-2 font-semibold" style={{ background: 'hsl(var(--success))', color: 'white' }}>
                  <CheckCircle className="w-4 h-4" />
                  Approve & Trigger Payout
                </Button>
              ) : (
                <Button variant="outline" className="w-full gap-2 font-semibold border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => toast.info('Creator notified via WhatsApp & email with required changes.')}>
                  <Send className="w-4 h-4" />
                  Send Revision Request to Creator
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
