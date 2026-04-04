import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Eye, EyeOff, Zap, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export default function Auth() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup'>(params.get('mode') === 'signup' ? 'signup' : 'signin');
  const [role, setRole] = useState<'creator' | 'brand'>((params.get('role') as any) || 'creator');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password) { toast.error('Fill in all fields!'); return; }
    setLoading(true);
    try {
      if (mode === 'signup') {
        if (!name) { toast.error('Name is required!'); setLoading(false); return; }
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name, role } },
        });
        if (error) throw error;
        toast.success('Account created! Check your email to confirm.', { duration: 6000 });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/dashboard');
      }
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div style={{ background: 'radial-gradient(ellipse 70% 50% at 50% 0%, hsl(25 95% 58% / 0.12), transparent 60%)' }} className="absolute inset-0" />
        <div style={{ background: 'radial-gradient(ellipse 40% 60% at 100% 100%, hsl(172 80% 46% / 0.08), transparent 60%)' }} className="absolute inset-0" />
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: 'linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Back */}
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />Back to home
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 md:p-8">
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl gradient-border flex items-center justify-center" style={{ background: 'hsl(var(--card))' }}>
              <span className="gradient-text font-heading font-bold text-lg">Y</span>
            </div>
            <span className="font-heading font-bold text-xl">Yukt</span>
          </div>

          <h1 className="font-heading text-xl md:text-2xl font-bold mb-1">
            {mode === 'signin' ? 'Welcome back!' : 'Join Yukt'}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {mode === 'signin' ? 'Sign in to your dashboard' : 'Start your creator journey today'}
          </p>

          {/* Mode toggle */}
          <div className="flex rounded-xl border border-border/50 overflow-hidden mb-5">
            {(['signin', 'signup'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)} className={`flex-1 py-2 text-sm font-medium capitalize transition-colors ${mode === m ? 'text-white' : 'text-muted-foreground hover:text-foreground'}`}
                style={mode === m ? { background: 'var(--gradient-aurora)' } : {}}>
                {m === 'signin' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={mode} initial={{ opacity: 0, x: mode === 'signup' ? 10 : -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-3">
              {mode === 'signup' && (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Full Name</label>
                    <Input value={name} onChange={e => setName(e.target.value)} placeholder="Priya Sharma" className="bg-secondary/40 border-border/50 focus:border-primary/40" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">I am a</label>
                    <div className="grid grid-cols-2 gap-2">
                      {([['creator', '🎬 Creator'], ['brand', '🏢 Brand']] as const).map(([r, label]) => (
                        <button key={r} onClick={() => setRole(r)}
                          className={`py-2.5 rounded-xl text-sm font-medium border transition-all ${role === r ? 'border-primary/50 bg-primary/15 text-primary' : 'border-border/50 text-muted-foreground hover:border-border'}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Email</label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="priya@example.com" className="bg-secondary/40 border-border/50 focus:border-primary/40" onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Password</label>
                <div className="relative">
                  <Input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 8 characters" className="bg-secondary/40 border-border/50 focus:border-primary/40 pr-10" onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
                  <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button onClick={handleSubmit} disabled={loading} className="w-full gap-2 font-semibold py-3 mt-2" style={{ background: loading ? undefined : 'var(--gradient-aurora)', color: 'white' }}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </Button>
            </motion.div>
          </AnimatePresence>

          <p className="text-center text-xs text-muted-foreground mt-4">
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')} className="text-primary hover:underline font-medium">
              {mode === 'signin' ? 'Sign up free' : 'Sign in'}
            </button>
          </p>
        </motion.div>

        <p className="text-center text-[11px] text-muted-foreground mt-4">
          By continuing, you agree to our Terms & Privacy Policy
        </p>
      </div>
    </div>
  );
}
