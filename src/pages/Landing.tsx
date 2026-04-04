import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, Zap, Users, Bot, ShieldCheck, IndianRupee,
  Smartphone, Star, TrendingUp, Bell, CheckCircle, Flame,
  Play, ChevronRight, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  { icon: Bot, title: 'AI Brief Generator', desc: 'Generate desi-relatable campaign briefs with dark humor guidelines — powered by AI in seconds.', color: 'text-primary', bg: 'bg-primary/10 border-primary/20' },
  { icon: IndianRupee, title: 'Milestone Payouts', desc: '30% on script, 70% on go-live. Transparent ₹ INR payments, zero chasing.', color: 'text-accent', bg: 'bg-accent/10 border-accent/20' },
  { icon: ShieldCheck, title: 'Smart Approvals', desc: 'AI checks for brand logo, keywords, and compliance before content goes live.', color: 'text-success', bg: 'bg-success/10 border-success/20' },
  { icon: Users, title: 'Direct Collaboration', desc: 'Brands connect with creators directly. No middlemen, no agency commissions.', color: 'text-primary', bg: 'bg-primary/10 border-primary/20' },
  { icon: Bell, title: 'Auto Notifications', desc: 'Real-time WhatsApp + email alerts for milestones, deadlines, and payments.', color: 'text-warning', bg: 'bg-warning/10 border-warning/20' },
  { icon: Smartphone, title: 'Mobile-First', desc: 'Built for Indian creators who manage everything from their smartphones.', color: 'text-accent', bg: 'bg-accent/10 border-accent/20' },
];

const stats = [
  { value: '2,400+', label: 'Active Creators' },
  { value: '₹4.2Cr', label: 'Total Paid Out' },
  { value: '340+', label: 'Brand Campaigns' },
  { value: '98%', label: 'Creator Satisfaction' },
];

const testimonials = [
  { name: 'Priya Sharma', role: 'Lifestyle Creator', handle: '@priyavibes', avatar: '👩🏽', quote: 'Yukt changed how I work with brands. Transparent payouts, zero drama. ₹1.2L earned in 3 months!' },
  { name: 'ChaiBrew Co', role: 'Brand Manager', handle: '@chaibrewco', avatar: '🏢', quote: 'Found 8 top creators for our Diwali campaign in 2 days. The AI brief tool is a game-changer.' },
  { name: 'Arjun Dev', role: 'Tech Creator', handle: '@arjuntech', avatar: '👨🏾', quote: 'The Masala AI rewrites my scripts to be more desi and relatable. Engagement went up 3x!' },
];

const steps = [
  { num: '01', title: 'Sign Up Free', desc: 'Join as a creator or brand in under 2 minutes.' },
  { num: '02', title: 'Match & Connect', desc: 'AI matches creators with brands based on vibe score & niche.' },
  { num: '03', title: 'Create & Earn', desc: 'Run campaigns with AI tools, get paid on milestones.' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div style={{ background: 'radial-gradient(ellipse 80% 50% at 50% -5%, hsl(25 95% 58% / 0.14), transparent 60%)' }} className="absolute inset-0" />
        <div style={{ background: 'radial-gradient(ellipse 50% 60% at 100% 80%, hsl(172 80% 46% / 0.07), transparent 60%)' }} className="absolute inset-0" />
        {/* Grid */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }} />
      </div>

      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-border/30" style={{ background: 'hsl(220 18% 5% / 0.85)', backdropFilter: 'blur(24px)' }}>
        <div className="container flex items-center justify-between h-14 md:h-16">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl gradient-border flex items-center justify-center" style={{ background: 'hsl(var(--card))' }}>
              <span className="gradient-text font-heading font-bold text-lg">Y</span>
            </div>
            <span className="font-heading font-bold text-xl tracking-tight">Yukt</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Testimonials</a>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground text-sm">
                Sign In
              </Button>
            </Link>
            <Link to="/auth?mode=signup">
              <Button size="sm" className="font-semibold text-sm px-4" style={{ background: 'var(--gradient-aurora)', color: 'white' }}>
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container relative z-10 pt-16 pb-20 md:pt-28 md:pb-36">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto text-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 text-sm font-medium mb-6"
            style={{ background: 'hsl(25 95% 58% / 0.08)', color: 'hsl(var(--primary))' }}
          >
            <Zap className="w-3.5 h-3.5" />
            India's #1 AI-Powered Creator–Brand Platform
            <span className="ml-1 animate-pulse">✦</span>
          </motion.div>

          <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.1] tracking-tight">
            Where Creators Meet<br />
            Brands.{' '}
            <span className="gradient-text">Directly.</span>
          </h1>

          <p className="text-muted-foreground text-base md:text-lg mt-6 max-w-2xl mx-auto leading-relaxed">
            AI-powered briefs, milestone payouts in ₹, real-time collaboration, and automated notifications — 
            everything Indian creators and brands need to grow together.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Link to="/auth?mode=signup&role=creator">
              <Button size="lg" className="w-full sm:w-auto font-semibold text-base px-8 gap-2" style={{ background: 'var(--gradient-aurora)', color: 'white' }}>
                Join as Creator 🎬
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/auth?mode=signup&role=brand">
              <Button size="lg" variant="outline" className="w-full sm:w-auto font-semibold text-base px-8 gap-2 border-border/60 hover:border-primary/40 hover:bg-primary/5">
                Join as Brand 🏢
              </Button>
            </Link>
          </div>

          {/* Trust line */}
          <p className="text-xs text-muted-foreground mt-4 flex items-center justify-center gap-1.5">
            <CheckCircle className="w-3 h-3 text-success" />
            Free to join • No commission • Instant payouts
          </p>
        </motion.div>

        {/* Hero visual — floating cards */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.7 }}
          className="mt-16 relative max-w-3xl mx-auto"
        >
          <div className="glass-card p-5 md:p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex gap-1.5">
                {['bg-destructive/70','bg-warning/70','bg-success/70'].map((c,i) => (
                  <div key={i} className={`w-2.5 h-2.5 rounded-full ${c}`} />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">Yukt Dashboard</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Total Earned', value: '₹1,45,000', trend: '+₹25K', color: 'text-success' },
                { label: 'Active Campaigns', value: '3', trend: '2 live', color: 'text-primary' },
                { label: 'Vibe Score', value: '88/100', trend: 'Top 12%', color: 'text-accent' },
                { label: 'Pending', value: '₹62,000', trend: 'In escrow', color: 'text-warning' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl p-3 border border-border/50" style={{ background: 'hsl(var(--card))' }}>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  <p className={`font-heading font-bold text-sm md:text-base ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] text-muted-foreground">{s.trend}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 p-2.5 rounded-lg border border-accent/20" style={{ background: 'hsl(172 80% 46% / 0.06)' }}>
              <Sparkles className="w-3.5 h-3.5 text-accent flex-shrink-0" />
              <p className="text-xs text-muted-foreground">
                <span className="text-accent font-medium">AI suggests:</span> Post between 7–9pm for 40% higher engagement this week 📈
              </p>
            </div>
          </div>

          {/* Floating notif cards */}
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute -top-4 -right-4 glass-card p-3 w-52 hidden md:block"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">🎉</span>
              <div>
                <p className="text-xs font-medium">Milestone Approved!</p>
                <p className="text-[10px] text-success">+₹15,000 unlocked</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, delay: 0.5 }}
            className="absolute -bottom-4 -left-4 glass-card p-3 w-48 hidden md:block"
          >
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-primary flex-shrink-0" />
              <div>
                <p className="text-xs font-medium">Masala AI Ready</p>
                <p className="text-[10px] text-muted-foreground">Script enhanced ✓</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="border-y border-border/30 py-10" style={{ background: 'hsl(220 16% 7%)' }}>
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <p className="font-heading text-2xl md:text-3xl font-bold gradient-text">{s.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container relative z-10 py-20 md:py-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="chip-primary mb-4">Platform Features</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold mt-3">
            Everything creators & brands need
          </h2>
          <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
            One platform to discover, collaborate, create, and get paid. No middlemen.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07 }}
              className={`glass-card-hover p-5 border ${feat.bg}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${feat.bg} mb-4`}>
                <feat.icon className={`w-5 h-5 ${feat.color}`} />
              </div>
              <h3 className="font-heading font-bold text-base mb-2">{feat.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-20 md:py-28" style={{ background: 'hsl(220 16% 7%)' }}>
        <div className="container">
          <div className="text-center mb-14">
            <span className="chip-teal mb-4">Simple Process</span>
            <h2 className="font-heading text-3xl md:text-4xl font-bold mt-3">How Yukt works</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {steps.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative text-center glass-card p-6"
              >
                <div className="font-heading text-4xl font-bold gradient-text mb-3">{step.num}</div>
                <h3 className="font-heading font-bold text-base mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.desc}</p>
                {i < steps.length - 1 && (
                  <ChevronRight className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 text-border hidden md:block" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="container py-20 md:py-28">
        <div className="text-center mb-14">
          <span className="chip-primary mb-4">Testimonials</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold mt-3">Loved by creators & brands</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-1 mb-3">
                {Array(5).fill(null).map((_, j) => (
                  <Star key={j} className="w-3.5 h-3.5 text-warning fill-warning" />
                ))}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <span className="text-2xl">{t.avatar}</span>
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role} · {t.handle}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-28 relative overflow-hidden">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 60% 80% at 50% 50%, hsl(25 95% 58% / 0.12), transparent 70%)' }} />
        <div className="container relative z-10 text-center max-w-2xl mx-auto">
          <h2 className="font-heading text-3xl md:text-5xl font-bold mb-4">
            Ready to grow <span className="gradient-text">together?</span>
          </h2>
          <p className="text-muted-foreground mb-8">Join thousands of creators and brands already on Yukt.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/auth?mode=signup&role=creator">
              <Button size="lg" className="w-full sm:w-auto font-semibold gap-2" style={{ background: 'var(--gradient-aurora)', color: 'white' }}>
                Start as Creator 🎬
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/auth?mode=signup&role=brand">
              <Button size="lg" variant="outline" className="w-full sm:w-auto font-semibold border-border/60">
                Start as Brand 🏢
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/30 py-8" style={{ background: 'hsl(220 18% 4%)' }}>
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg gradient-border flex items-center justify-center" style={{ background: 'hsl(var(--card))' }}>
              <span className="gradient-text font-heading font-bold text-sm">Y</span>
            </div>
            <span className="font-heading font-bold">Yukt</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © 2026 Yukt. Built for India's creator economy. 🇮🇳
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
