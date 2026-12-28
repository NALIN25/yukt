import { ArrowUp, Check, Sparkles, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { read, save, type Proposal } from "@/lib/acts";
import { reason, stream, type Turn } from "@/lib/ai";
import { inr, shortDate } from "@/lib/format";
import { KINDS, REVENUE } from "@/lib/platforms";
import { useAction } from "@/lib/store";
import { summary } from "@/lib/summary";
import { PlatformIcon } from "./bits";

interface Said extends Turn { proposals: (Proposal & { state: "open" | "saved" | "skipped" })[]; error?: string }
const STARTERS = {
  creator: ["Plan three posts for next week", "What worked best this month, and why?", "How much did I earn, and what is still owed?"],
  brand: ["Which creators should I check on today?", "Draft a campaign for our next launch", "What worked best for us this month?"],
  manager: ["Plan three posts for next week", "What should this account do more of?", "Write a short monthly update for the client"],
};
const WHERE = { posts: "/dashboard/content", income: "/dashboard/revenue", campaign: "/dashboard/campaigns" };

function Card({ p, onSave, onSkip, busy, allowed }: { p: Said["proposals"][number]; onSave: (p: Proposal) => void; onSkip: () => void; busy: boolean; allowed: boolean }) {
  const [out, setOut] = useState<number[]>([]);
  const chosen = p.type === "posts" ? { ...p, posts: p.posts.filter((_, i) => !out.includes(i)) } : p;
  const count = chosen.type === "posts" ? chosen.posts.length : 1;
  return (
    <div className="rise rounded-xl border bg-card p-4">
      {p.type === "posts" && (
        <ul className="space-y-3">
          {p.posts.map((x, i) => (
            <li key={i}>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1.5 h-4 w-4 accent-primary" disabled={p.state !== "open"} checked={p.state === "saved" || !out.includes(i)} onChange={() => setOut(out.includes(i) ? out.filter((o) => o !== i) : [...out, i])} />
                <span className="min-w-0 flex-1"><span className="block font-medium leading-snug">{x.title}</span><span className="text-sm text-muted-foreground">{KINDS[x.kind]}, {shortDate(x.date)}</span>{x.caption && <span className="mt-0.5 line-clamp-2 block text-sm">{x.caption}</span>}</span>
                <PlatformIcon id={x.platform} size={26} />
              </label>
            </li>
          ))}
        </ul>
      )}
      {p.type === "income" && <p><b className="font-heading text-xl font-semibold">{inr(p.amount)}</b><span className="block text-sm text-muted-foreground">{REVENUE[p.kind]}, {shortDate(p.date)}{p.note && `. ${p.note}`}</span></p>}
      {p.type === "campaign" && <div><p className="font-medium">{p.title}</p><p className="mt-1 line-clamp-4 text-sm">{p.description}</p><p className="mt-1 text-sm text-muted-foreground">{p.budget ? inr(p.budget) : "No budget yet"}{p.deadline && `, by ${shortDate(p.deadline)}`}</p></div>}
      <div className="mt-4 flex items-center gap-2 border-t pt-3">
        {p.state === "saved" ? <span className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-success" aria-hidden />Saved. <Link className="rounded text-primary underline underline-offset-4" to={WHERE[p.type]}>Open it</Link></span>
          : p.state === "skipped" ? <span className="text-sm text-muted-foreground">Not added</span>
          : !allowed ? <span className="text-sm text-muted-foreground">Your role on this account cannot add this.</span>
          : <><Button size="sm" disabled={busy || !count} onClick={() => onSave(chosen)}>{p.type === "posts" ? `Add ${count} to calendar` : p.type === "income" ? "Save income" : "Save as draft"}</Button><Button size="sm" variant="ghost" onClick={onSkip}>Not now</Button></>}
      </div>
    </div>
  );
}

/** A conversation about the account on screen. It can prepare work, and the person confirms before it is saved. */
export default function Assistant({ open, question, onClose }: { open: boolean; question?: string; onClose: () => void }) {
  const { demo } = useAuth();
  const { ownerId, owner, isMine, canEdit, canSeeMoney } = useWorkspace();
  const { run, busy } = useAction();
  const [said, setSaid] = useState<Said[]>([]);
  const [text, setText] = useState("");
  const [running, setRunning] = useState(false);
  const abort = useRef<AbortController>();
  const end = useRef<HTMLDivElement>(null);
  const now = useRef(said);
  now.current = said;
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [said]);

  const ask = useCallback(async (words: string) => {
    if (!words.trim()) return;
    abort.current?.abort();
    const mine = (abort.current = new AbortController());
    // Earlier turns go along as text, including what became of anything it prepared.
    const history: Turn[] = now.current.map((s) => ({ role: s.role, content: [s.content, ...s.proposals.map((p) => `[You prepared ${p.type}: ${JSON.stringify(p)}]`)].filter(Boolean).join("\n") }));
    const patch = (f: (last: Said) => Said) => !mine.signal.aborted && setSaid((all) => [...all.slice(0, -1), f(all[all.length - 1])]);
    setText("");
    setRunning(true);
    setSaid((all) => [...all, { role: "user", content: words.trim(), proposals: [] }, { role: "assistant", content: "", proposals: [] }]);
    try {
      const account = await summary(ownerId, canSeeMoney).catch(() => null);
      if (mine.signal.aborted) return;
      await stream("chat", { question: words.trim(), role: owner.role, account }, {
        history, signal: mine.signal,
        onText: (content) => patch((last) => ({ ...last, content })),
        onAct: (act) => { const p = read(act); if (p) patch((last) => ({ ...last, proposals: [...last.proposals, { ...p, state: "open" }] })); },
      });
    } catch (e) {
      patch((last) => ({ ...last, error: reason(e) }));
    } finally {
      if (abort.current === mine) setRunning(false);
    }
  }, [ownerId, owner.role, canSeeMoney]);
  useEffect(() => { if (open && question) void ask(question); }, [open, question, ask]);

  const mark = (turn: number, i: number, state: "saved" | "skipped", as?: Proposal) =>
    setSaid((all) => all.map((s, t) => (t === turn ? { ...s, proposals: s.proposals.map((p, n) => (n === i ? { ...(as ?? p), state } : p)) } : s)));
  const may = (p: Proposal) => canEdit && (p.type === "posts" || (p.type === "income" ? canSeeMoney : isMine));
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-[27rem]">
        <div className="border-b px-5 py-4 pr-12"><SheetTitle className="text-lg">Yukt AI</SheetTitle><SheetDescription>{isMine ? "Knows your posts, numbers and deals." : `Looking at ${owner.name}'s account.`}{demo && " Example answers in this demo."}</SheetDescription></div>
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5" role="log" aria-label="Conversation" aria-busy={running}>
          {!said.length && (
            <div className="settle space-y-2">
              <p className="pb-2 text-muted-foreground">Ask about your numbers, or have it plan posts and note income. Nothing is saved until you say so.</p>
              {STARTERS[owner.role].map((q) => <button key={q} onClick={() => ask(q)} className="flex w-full items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left font-medium transition-colors hover:border-primary hover:text-primary"><Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden />{q}</button>)}
            </div>
          )}
          {said.map((s, t) => s.role === "user" ? (
            <p key={t} className="rise ml-10 w-fit max-w-full justify-self-end whitespace-pre-line rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-background" style={{ marginLeft: "auto" }}>{s.content}</p>
          ) : (
            <div key={t} className="space-y-3">
              {!s.content && !s.error && running && t === said.length - 1 && <p className="animate-pulse text-muted-foreground">Reading {isMine ? "your" : "the"} numbers…</p>}
              {s.content && <div className="prose-yukt"><ReactMarkdown disallowedElements={["img"]}>{s.content}</ReactMarkdown></div>}
              {s.proposals.map((p, i) => <Card key={i} p={p} busy={busy} allowed={may(p)} onSkip={() => mark(t, i, "skipped")} onSave={async (chosen) => { if (await run(() => save(chosen, ownerId, owner), "Saved")) mark(t, i, "saved", chosen); }} />)}
              {s.error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{s.error}</p>}
            </div>
          ))}
          <div ref={end} />
        </div>
        <form className="border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
          <div className="flex items-end gap-2">
            <Textarea aria-label="Your question" rows={2} maxLength={3000} className="min-h-0 resize-none" placeholder="Ask, or tell it what to prepare" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!running) void ask(text); } }} />
            {running ? <Button type="button" size="icon" variant="outline" aria-label="Stop" onClick={() => { abort.current?.abort(); setRunning(false); }}><Square /></Button> : <Button size="icon" aria-label="Send" disabled={!text.trim()}><ArrowUp /></Button>}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">AI can be wrong. Check it before you act on it.</p>
        </form>
      </SheetContent>
    </Sheet>
  );
}
