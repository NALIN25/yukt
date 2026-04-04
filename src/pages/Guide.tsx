import { motion } from 'framer-motion';
import { BookOpen, Zap, IndianRupee, ShieldCheck, Bell, Flame, Sparkles, ChevronRight, ExternalLink } from 'lucide-react';

const sections = [
  {
    icon: Zap, color: 'text-primary', bg: 'bg-primary/10 border-primary/20',
    title: 'Getting Started',
    steps: [
      { title: 'Complete your profile', desc: 'Add your niche, social handles, UPI ID and GSTIN for smooth payments.' },
      { title: 'Build your Vibe Score', desc: 'Your Vibe Score (0-100) is calculated from engagement rate (40%), posting consistency (30%), and brand fit (30%). Higher score = better brand matches.' },
      { title: 'Discover campaigns', desc: 'Browse active brand campaigns and apply directly — no middlemen.' },
    ],
  },
  {
    icon: IndianRupee, color: 'text-success', bg: 'bg-success/10 border-success/20',
    title: 'How Payments Work',
    steps: [
      { title: '30/70 Milestone Split', desc: 'You receive 30% (₹X) when your script is approved, and 70% when content goes live.' },
      { title: 'Escrow Protection', desc: 'Brand deposits the full amount before you start. Funds are held safely until milestones are met.' },
      { title: 'UPI Payouts', desc: 'Payments hit your UPI ID within 24 hours of milestone approval. No bank delays.' },
    ],
  },
  {
    icon: Sparkles, color: 'text-accent', bg: 'bg-accent/10 border-accent/20',
    title: 'Using AI Tools',
    steps: [
      { title: 'AI Brief Generator', desc: 'Brands use this to create detailed campaign briefs. As a creator, you receive structured briefs with clear dos/don\'ts, format, and KPIs.' },
      { title: 'Masala AI', desc: 'Paste your bland script → choose spice level → get a desi, relatable version. Supports Hinglish, Gen-Z tone, and emotional styles.' },
      { title: 'AI Compliance Check', desc: 'Before submitting, paste your video URL. AI scans for brand logo, keywords, CTA, and compliance. Fixes any issues first!' },
    ],
  },
  {
    icon: Bell, color: 'text-warning', bg: 'bg-warning/10 border-warning/20',
    title: 'Notifications & Alerts',
    steps: [
      { title: 'In-App Notifications', desc: 'Real-time alerts for milestone approvals, payment releases, deadline reminders, and brand messages.' },
      { title: 'WhatsApp Alerts', desc: 'Critical alerts (deadline < 48h, payment released) are sent directly to your WhatsApp via integrated messaging.' },
      { title: 'Email Notifications', desc: 'Contracts, approvals, and payment receipts are sent to your registered email automatically.' },
    ],
  },
  {
    icon: ShieldCheck, color: 'text-success', bg: 'bg-success/10 border-success/20',
    title: 'Content Guidelines',
    steps: [
      { title: 'Always disclose sponsorship', desc: 'Use #Ad or #Sponsored. ASCI and platform guidelines require disclosure — Yukt flags non-disclosure automatically.' },
      { title: 'Brand logo visibility', desc: 'Most brands require their logo to appear clearly for at least 3 seconds. The AI checker will verify this.' },
      { title: 'No unauthorized claims', desc: 'Never make health/medical claims for products. Brand guidelines in your contract specify restricted language.' },
    ],
  },
];

export default function Guide() {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'hsl(172 80% 46% / 0.15)', border: '1px solid hsl(172 80% 46% / 0.3)' }}>
            <BookOpen className="w-5 h-5 text-accent" />
          </div>
          <h1 className="font-heading text-2xl md:text-3xl font-bold">Creator Guide</h1>
        </div>
        <p className="text-muted-foreground text-sm mt-1">Everything you need to know to grow on Yukt.</p>
      </div>

      <div className="space-y-5">
        {sections.map((section, si) => (
          <motion.div key={section.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: si * 0.07 }}
            className={`glass-card border overflow-hidden ${section.bg}`}>
            <div className="px-5 py-4 border-b border-border/30 flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${section.bg}`}>
                <section.icon className={`w-4 h-4 ${section.color}`} />
              </div>
              <h2 className="font-heading font-bold text-base">{section.title}</h2>
            </div>
            <div className="divide-y divide-border/20">
              {section.steps.map((step, i) => (
                <div key={i} className="px-5 py-3.5 flex items-start gap-3 hover:bg-secondary/20 transition-colors">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px] font-bold ${section.bg} ${section.color}`}>
                    {i + 1}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{step.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="glass-card p-5 border border-primary/20" style={{ background: 'hsl(25 95% 58% / 0.06)' }}>
        <div className="flex items-start gap-3">
          <Flame className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm mb-1">Pro Tip from Top Creators 🏆</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Creators with a Vibe Score above 85 get 3x more brand invites. Post consistently (5+ times/week), 
              reply to comments within 2 hours, and always use Masala AI to make your scripts more engaging. 
              Brands love authentic creators who understand their Indian audience!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
