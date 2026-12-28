import { Link2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ConnectMeta } from "@/components/app/ConnectMeta";
import { Field, Loading, Modal, PageHeader, Panel, PlatformIcon, Problem, Submit, Tag } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { api, useServerStatus } from "@/lib/ai";
import { ago, cleanUrl, compact, percent } from "@/lib/format";
import { platformIds, PLATFORMS, SYNCED } from "@/lib/platforms";
import { store, useAction, useList } from "@/lib/store";
import type { PlatformId, SocialAccount } from "@/lib/types";

const LINKS: Partial<Record<PlatformId, (h: string) => string>> = {
  instagram: (h) => `https://www.instagram.com/${h}`, youtube: (h) => `https://www.youtube.com/@${h}`, x: (h) => `https://x.com/${h}`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`, threads: (h) => `https://www.threads.net/@${h}`, pinterest: (h) => `https://www.pinterest.com/${h}`, snapchat: (h) => `https://www.snapchat.com/add/${h}`,
};
const guessLink = (p: PlatformId, handle: string) => (/^@?[\w.-]+$/.test(handle) ? LINKS[p]?.(handle.replace(/^@/, "")) ?? null : null);

function Editor({ account, platform, ownerId, onClose }: { account?: SocialAccount; platform: PlatformId; ownerId: string; onClose: () => void }) {
  const { run, busy } = useAction();
  const p = PLATFORMS[platform];
  const [f, setF] = useState({ handle: account?.handle || "", url: account?.url || "", followers: String(account?.followers ?? ""), views: String(account?.avg_views ?? ""), rate: String(account?.engagement_rate ?? "") });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const wa = platform === "whatsapp";
  return (
    <Modal open onClose={onClose} title={account ? `Edit ${p.name}` : `Add ${p.name}`} note={wa ? "WhatsApp has no public analytics. Only you and your team see this number." : "These numbers are shown on your profile as self-reported."}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const url = cleanUrl(f.url);
        if (f.url.trim() && !url) return void toast.error("That link does not look right.");
        const row = { handle: f.handle.trim(), url: url || guessLink(platform, f.handle.trim()), followers: Math.round(Number(f.followers) || 0), avg_views: f.views ? Math.round(Number(f.views)) : null, engagement_rate: f.rate ? Number(f.rate) : null };
        if (await run(() => (account ? store().update("social_accounts", { id: account.id }, row) : store().insert("social_accounts", { user_id: ownerId, platform, ...row })), account ? "Saved" : `${p.name} added`)) onClose();
      }}>
        <Field label={wa ? "Business number or channel name" : platform === "facebook" || platform === "linkedin" ? "Page name" : "Handle"}>{(id) => <Input id={id} required maxLength={100} value={f.handle} onChange={set("handle")} placeholder={LINKS[platform] ? "@yourname" : ""} />}</Field>
        <Field label={p.followers[0].toUpperCase() + p.followers.slice(1)}>{(id) => <Input id={id} type="number" inputMode="numeric" required min={0} max={2000000000} value={f.followers} onChange={set("followers")} />}</Field>
        {!wa && <div className="grid grid-cols-2 gap-3"><Field label="Average views">{(id) => <Input id={id} type="number" inputMode="numeric" min={0} max={2000000000} value={f.views} onChange={set("views")} />}</Field><Field label="Engagement (%)">{(id) => <Input id={id} type="number" step="0.1" min={0} max={100} value={f.rate} onChange={set("rate")} />}</Field></div>}
        <Field label="Link (optional)">{(id) => <Input id={id} maxLength={500} value={f.url} onChange={set("url")} />}</Field>
        <Submit busy={busy} className="w-full">{account ? "Save" : "Add account"}</Submit>
      </form>
    </Modal>
  );
}

/** One Meta login covers both. */
const META: PlatformId[] = ["instagram", "facebook"];

export default function Accounts() {
  const { demo } = useAuth();
  const { ownerId, isMine, canEdit } = useWorkspace();
  const status = useServerStatus();
  const { run, busy } = useAction();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<{ platform: PlatformId; account?: SocialAccount } | null>(null);
  const { rows, loading, error } = useList("social_accounts", { eq: { user_id: ownerId }, order: ["followers", "desc"] });
  const [removing, setRemoving] = useState<SocialAccount | null>(null);
  const told = useRef(false);
  useEffect(() => {
    if (told.current || !params.size) return;
    told.current = true;
    const connected = params.get("connected");
    const name = connected === "meta" ? "Meta" : PLATFORMS[connected as PlatformId]?.name;
    if (name) toast.success(`${name} connected. Your posts and numbers are on their way.`);
    else if (params.get("error")) toast.error("The connection did not go through. Try again, and allow every permission it asks for.");
    setParams({}, { replace: true });
  }, [params, setParams]);
  if (loading) return <Loading />;
  if (error) return <Problem error={error} />;
  const viaMeta = !!status?.connect.includes("meta");
  const can = (p: PlatformId) => isMine && !demo && !!status && (status.connect.includes(p) || (viaMeta && META.includes(p)));
  const connect = (p: PlatformId) => run(async () => { location.href = (await (await api(`/api/connect/${viaMeta && META.includes(p) ? "meta" : p}`)).json()).url; });
  const synced = rows.some((a) => a.source === "api");
  return (
    <>
      <PageHeader title="Accounts" note="Every platform you use, in one place.">
        {synced && isMine && <Button variant="outline" disabled={busy || !!demo} onClick={() => run(async () => { const r = await (await api("/api/sync")).json(); if (r.failed) throw new Error("Some accounts could not be updated. Check them below."); }, "Up to date")}><RefreshCw className={busy ? "animate-spin" : ""} />Update now</Button>}
      </PageHeader>
      <div className="space-y-5">
        <ConnectMeta />
        {rows.length > 0 && (
          <Panel title="Your accounts">
            <ul className="-my-4 divide-y">
              {rows.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                  <PlatformIcon id={a.platform} size={40} />
                  <div className="min-w-0 flex-1 basis-48"><p className="flex flex-wrap items-center gap-2 font-medium"><span className="truncate">{a.handle}</span><Tag tone={a.source === "api" ? "good" : "neutral"}>{a.source === "api" ? "Automatic" : "By hand"}</Tag></p><p className="text-sm text-muted-foreground">{compact(a.followers)} {PLATFORMS[a.platform].followers}{a.engagement_rate ? `, ${percent(a.engagement_rate)} engagement` : ""}{a.last_synced_at ? `, updated ${ago(a.last_synced_at)}` : ""}</p>{a.sync_error && <p className="text-sm text-destructive">{a.sync_error}</p>}</div>
                  <div className="flex gap-1">
                    {a.sync_error && can(a.platform) && <Button size="sm" variant="outline" disabled={busy} onClick={() => connect(a.platform)}>Connect again</Button>}
                    {canEdit && a.source === "manual" && <Button variant="ghost" size="icon" aria-label={`Edit ${PLATFORMS[a.platform].name}`} onClick={() => setEditing({ platform: a.platform, account: a })}><Pencil /></Button>}
                    {isMine && <Button variant="ghost" size="icon" disabled={busy} aria-label={`Remove ${PLATFORMS[a.platform].name} ${a.handle}`} onClick={() => setRemoving(a)}><Trash2 /></Button>}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {canEdit && (
          <Panel title="Add a platform">
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {platformIds.map((p) => (
                <li key={p} className="flex items-center gap-3 border-t py-3">
                  <PlatformIcon id={p} size={36} />
                  <div className="min-w-0 flex-1"><p className="font-medium">{PLATFORMS[p].name}</p><p className="text-sm text-muted-foreground">{can(p) ? "Followers, posts and views update on their own" : p === "whatsapp" ? "Keep your number and audience size here" : "Enter your numbers yourself"}</p></div>
                  {can(p) ? <Button size="sm" disabled={busy} onClick={() => connect(p)}><Link2 />Connect</Button> : <Button size="sm" variant="outline" onClick={() => setEditing({ platform: p })}><Plus />Add</Button>}
                </li>
              ))}
            </ul>
            {!demo && status && isMine && SYNCED.some((p) => !can(p)) && <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">Automatic numbers for {SYNCED.filter((p) => !can(p)).map((p) => PLATFORMS[p].name).join(", ")} are not switched on for this site yet. Until then you can type them in.</p>}
          </Panel>
        )}
      </div>
      <Modal open={!!removing} onClose={() => setRemoving(null)} title={`Remove ${removing?.handle}?`} note="Its follower history goes too. Its posts stay in Content, but their numbers stop updating.">
        <div className="flex gap-2"><Button variant="destructive" disabled={busy} onClick={async () => { if (await run(() => store().remove("social_accounts", removing!.id), "Removed")) setRemoving(null); }}>Remove account</Button><Button variant="outline" onClick={() => setRemoving(null)}>Keep it</Button></div>
      </Modal>
      {editing && <Editor {...editing} ownerId={ownerId} onClose={() => setEditing(null)} />}
    </>
  );
}
