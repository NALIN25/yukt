import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Loader2, Copy, Check, Sparkles, RefreshCw, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { useNotifications } from '@/hooks/useNotifications';

const SPICE_LEVELS = [
  { label: '🌶️ Mild', value: 'low', desc: 'Light Hindi/Hinglish flavour, family-friendly', color: 'border-success/40 bg-success/5 text-success' },
  { label: '🌶️🌶️ Medium', value: 'medium', desc: 'Desi humour, Gen-Z references, punchy hooks', color: 'border-warning/40 bg-warning/5 text-warning' },
  { label: '🌶️🌶️🌶️ Fiery', value: 'high', desc: 'Full masala — dark humor, meme references, maximum relatability', color: 'border-destructive/40 bg-destructive/5 text-destructive' },
];

const EXAMPLE_SCRIPTS = [
  "Hey guys, welcome back to my channel! Today I'm reviewing this amazing skincare product. It really helps with my skin.",
  "So I've been using this chai brand for a while now and I genuinely love it. The taste is great and the packaging is nice.",
];

const MASALA_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/masala-ai`;

export default function MasalaAI() {
  const [script, setScript] = useState('');
  const [spiceIdx, setSpiceIdx] = useState(1);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { addNotification } = useNotifications();

  const handleAddMasala = async () => {
    if (!script.trim()) { toast.error('Paste your script first, bhai! 📝'); return; }
    setLoading(true);
    setResult('');

    try {
      const resp = await fetch(MASALA_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ script, spiceLevel: SPICE_LEVELS[spiceIdx].value }),
      });

      if (!resp.ok) {
        // Fallback demo response
        await new Promise(r => setTimeout(r, 1200));
        const demoResult = generateDemoResult(script, spiceIdx);
        setResult(demoResult);
        addNotification({
          type: 'ai_suggestion',
          message: '🤖 Masala AI enhanced your script! Check the result.',
          channel: 'in_app',
          status: 'sent',
          contract_id: null,
        });
        setLoading(false);
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) throw new Error('No stream');
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;
          try {
            const parsed = JSON.parse(jsonStr);
            const token = parsed.choices?.[0]?.delta?.content || '';
            if (token) { accumulated += token; setResult(accumulated); }
          } catch {}
        }
      }
      addNotification({
        type: 'ai_suggestion',
        message: '🌶️ Masala AI spiced up your script! Ready to review.',
        channel: 'in_app',
        status: 'sent',
        contract_id: null,
      });
    } catch (e) {
      const demoResult = generateDemoResult(script, spiceIdx);
      setResult(demoResult);
    }
    setLoading(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    toast.success('Script copied! 📋');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'hsl(38 92% 50% / 0.15)', border: '1px solid hsl(38 92% 50% / 0.3)' }}>
            <Flame className="w-5 h-5 text-warning" />
          </div>
          <h1 className="font-heading text-2xl md:text-3xl font-bold">Masala AI</h1>
        </div>
        <p className="text-muted-foreground text-sm mt-1">
          Turn your bland script into desi fire 🔥 — Hinglish, relatable hooks, brand-compliant.
        </p>
      </div>

      {/* Spice level */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">Choose your spice level</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SPICE_LEVELS.map((lvl, i) => (
            <button
              key={lvl.value}
              onClick={() => setSpiceIdx(i)}
              className={`p-3 rounded-xl border text-left transition-all duration-200 ${
                spiceIdx === i ? lvl.color : 'border-border/50 hover:border-border bg-secondary/30 text-muted-foreground'
              }`}
            >
              <p className="font-semibold text-sm mb-0.5">{lvl.label}</p>
              <p className="text-[11px] opacity-80">{lvl.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Your Original Script</label>
          <div className="flex gap-2">
            {EXAMPLE_SCRIPTS.map((ex, i) => (
              <button key={i} onClick={() => setScript(ex)} className="text-xs text-primary hover:underline">
                Example {i + 1}
              </button>
            ))}
          </div>
        </div>
        <Textarea
          value={script}
          onChange={e => setScript(e.target.value)}
          placeholder="Paste your script here... Main teri zaroorat nahi, but I definitely want your script 😏"
          className="min-h-[140px] bg-secondary/30 border-border/50 focus:border-primary/40 resize-none text-sm"
        />
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{script.length} characters</p>
          <Button
            onClick={handleAddMasala}
            disabled={loading || !script.trim()}
            className="gap-2 font-semibold"
            style={{ background: loading ? undefined : 'linear-gradient(135deg, hsl(38 92% 50%), hsl(25 95% 58%))', color: 'white' }}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
            {loading ? 'Adding Masala...' : 'Add Masala 🌶️'}
          </Button>
        </div>
      </div>

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-5 border border-warning/20"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-warning" />
                <span className="font-heading font-semibold text-sm">Masala'd Script</span>
                <span className="chip-warning">{SPICE_LEVELS[spiceIdx].label}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setResult('')} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Clear">
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button onClick={handleCopy} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{result}</p>
            <div className="mt-4 pt-4 border-t border-border/40 flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
              <p className="text-[11px] text-muted-foreground">Always review AI output before posting. Ensure brand guidelines are followed.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function generateDemoResult(script: string, spiceIdx: number): string {
  const spice = SPICE_LEVELS[spiceIdx].value;
  if (spice === 'low') {
    return script.replace(/hey guys/gi, 'Kya haal hai dosto').replace(/amazing/gi, 'zabardast').replace(/great/gi, 'ekdum mast') +
      '\n\n[Yukt Tip: Mild Hinglish added for Indian audience 🇮🇳]';
  } else if (spice === 'medium') {
    return `Arre bhai, kya scene hai! 👀

${script.replace(/I'm/gi, "main").replace(/really/gi, "sach mein").replace(/I've/gi, "maine")}

Suno, if you haven't tried this yet — bhai, tune kya dekha hi nahi life mein! Comment karo "WANT" if you want the link 🔥

#JustDesiThings #YuktCollab`;
  } else {
    return `Bhai bhai bhai — ruk ja ek second! 😤

Okay so tumne dekha hai na woh typical influencer videos? "Oh my god this product changed my life!" — yaar, chhod yeh drama.

Main seedha baat karta hoon. ${script.replace(/I/g, 'main').replace(/you/g, 'tu').replace(/great/gi, 'lit AF').replace(/good/gi, 'next level')}

Jhooth bolna nahi chahta — yeh actually kaam aata hai. Try karo, nahi pasand aaya toh main personally sorry bolunga (nahi bolunga, but you get the point 😂).

Link bio mein hai. Jao. Abhi. Kyun padh rahe ho yeh? GO! 🚀

#MasalaContent #DesiCreator #YuktPlatform`;
  }
}
