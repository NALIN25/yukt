import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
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
import { Panel, PlatformIcon } from "./bits";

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
    <Panel
      title={<>Three posts to make next{demo && <span className="font-body text-sm font-normal text-muted-foreground"> (example)</span>}</>}
      action={!go ? <Button size="sm" variant="outline" onClick={() => setAsked(true)}>Write today's plan</Button>
        : error ? <Button size="sm" variant="outline" disabled={isFetching} onClick={() => refetch()}>Try again</Button>
        : data && <button className="text-link text-sm" onClick={() => openAssistant("Plan three posts for next week")}>Ask AI for others</button>}
    >
      <p className="max-w-2xl text-muted-foreground" role={error ? "alert" : undefined} aria-busy={isFetching}>
        {data ? data.headline : error ? `Today's plan did not finish. ${reason(error)}` : go ? "Reading your last posts…" : "AI can plan them from your own numbers."}
      </p>
      {data && (
        <ol className="mt-4 divide-y border-t">
          {data.moves.map((m, i) => (
            <li key={i} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[8rem_minmax(0,1.3fr)_minmax(0,1fr)_9.5rem]">
              <p className="text-sm"><span className="font-medium">{shortDate(inDays(m.in_days))}</span><span className="flex items-center gap-1.5 text-muted-foreground">{m.platform in PLATFORMS && <PlatformIcon id={m.platform} size={18} className="rounded" />}{KINDS[m.kind] ?? "Post"}</span></p>
              <div><h3 className="font-body font-medium">{m.title}</h3><p className="text-muted-foreground">Open with: "{m.opening}"</p></div>
              <p className="text-sm text-muted-foreground">{m.why}</p>
              {canEdit && (added.includes(i) ? <p className="flex h-9 items-center gap-2 text-sm md:justify-self-end"><Check className="h-4 w-4 text-success" aria-hidden />On your calendar</p>
                : <Button size="sm" variant="outline" className="justify-self-start md:justify-self-end" disabled={busy} onClick={() => add(i)}>Add to calendar</Button>)}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
