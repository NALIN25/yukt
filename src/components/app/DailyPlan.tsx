import { useQuery } from "@tanstack/react-query";
import { Check, Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { addPost, inDays } from "@/lib/acts";
import { reason, shaped, useServerStatus, type Plan } from "@/lib/ai";
import { openAssistant } from "@/lib/assistant";
import { useOff } from "@/lib/automations";
import { shortDate } from "@/lib/format";
import { KINDS, PLATFORMS } from "@/lib/platforms";
import { useAction } from "@/lib/store";
import { summary } from "@/lib/summary";
import { PlatformIcon } from "./bits";

interface Saved { plan: Plan; added: number[] }
const load = (key: string): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};
/** Keeps one plan for each account and drops older days. */
const keep = (key: string, value: Saved) => {
  try {
    const about = key.slice(0, key.lastIndexOf(":"));
    for (const k of Object.keys(localStorage)) if (k.startsWith(about) && k !== key) localStorage.removeItem(k);
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Without storage the plan is written again next time.
  }
};

/** Three posts worth making this week, written once a day from the account's own numbers. */
export function DailyPlan() {
  const { demo } = useAuth();
  const { ownerId, canEdit } = useWorkspace();
  const status = useServerStatus();
  const { off, ready } = useOff();
  const { run, busy } = useAction();
  const key = `yukt-plan:${ownerId}:${inDays(0)}`;
  const [asked, setAsked] = useState(false);
  const on = !!demo || (!!status?.ai && ready);
  const go = on && (asked || !!load(key) || !off.includes("plan"));
  // Kept out of the shared refresh after each change, so a plan is written once and not again.
  const { data, error, refetch, isFetching } = useQuery({
    queryKey: ["daily-plan", key], enabled: go, staleTime: Infinity, gcTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
    queryFn: async () => {
      const old = !demo && load(key);
      if (old) return old.plan;
      const plan = await shaped("plan", { account: await summary(ownerId, false) });
      if (!demo) keep(key, { plan, added: [] });
      return plan;
    },
  });
  const [added, setAdded] = useState<number[]>(() => (demo ? [] : load(key)?.added ?? []));
  if (!on) return null;
  const add = async (i: number) => {
    const m = data!.moves[i];
    const post = { title: m.title.slice(0, 200), platform: m.platform in PLATFORMS ? m.platform : "instagram" as const, kind: m.kind, date: inDays(Math.min(7, Math.max(1, m.in_days))), caption: m.opening };
    if (!(await run(() => addPost(ownerId, post), "Added to your calendar"))) return;
    const next = [...added, i];
    setAdded(next);
    if (!demo) keep(key, { plan: data!, added: next });
  };
  return (
    <section aria-label="Today's plan from AI" aria-busy={isFetching} className="overflow-hidden rounded-xl bg-foreground text-background dark:border dark:bg-card dark:text-foreground">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5 pb-4 md:p-6 md:pb-5">
        <div className="min-w-0 flex-1 basis-64">
          <p className="flex items-center gap-2 text-sm opacity-75"><Sparkles className="h-4 w-4 text-marigold" aria-hidden />Today's plan, from your own numbers{demo && " (example)"}</p>
          <h2 className="mt-2 max-w-2xl text-xl font-semibold md:text-2xl">{data ? data.headline : error ? "Today's plan did not finish." : go ? <span className="animate-pulse">Reading your last posts…</span> : "Want three posts worth making this week?"}</h2>
          {!!error && <p role="alert" className="mt-1 text-sm opacity-80">{reason(error)}</p>}
        </div>
        {!go && <Button onClick={() => setAsked(true)}>Write today's plan</Button>}
        {!!error && <Button disabled={isFetching} onClick={() => refetch()}>Try again</Button>}
        {data && <button className="rounded text-sm underline underline-offset-4 opacity-80 hover:opacity-100" onClick={() => openAssistant("Plan three posts for next week")}>Ask for other ideas</button>}
      </div>
      {data && (
        <ol className="settle grid border-t border-white/15 md:grid-cols-3 max-md:divide-y md:divide-x [&>*]:border-white/15">
          {data.moves.map((m, i) => (
            <li key={i} className="flex flex-col p-5 md:p-6">
              <p className="flex items-center gap-2 text-sm opacity-75">{m.platform in PLATFORMS && <PlatformIcon id={m.platform} size={22} className="rounded-md" />}{KINDS[m.kind] ?? "Post"}, {shortDate(inDays(m.in_days))}</p>
              <h3 className="mt-2 text-lg font-semibold">{m.title}</h3>
              <p className="mt-1 opacity-90">"{m.opening}"</p>
              <p className="mt-2 flex-1 text-sm opacity-75">{m.why}</p>
              {canEdit && (added.includes(i) ? <p className="mt-4 flex h-9 items-center gap-2 text-sm"><Check className="h-4 w-4 text-marigold" aria-hidden />On your calendar</p>
                : <Button size="sm" className="mt-4 self-start" disabled={busy} onClick={() => add(i)}><Plus />Add to calendar</Button>)}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
