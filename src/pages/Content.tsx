import { CalendarDays, ChevronLeft, ChevronRight, ExternalLink, Plus, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Answer } from "@/components/app/Answer";
import { Empty, Field, Loading, Modal, PageHeader, PlatformIcon, Problem, Segmented, Submit } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/AuthContext";
import { useAi } from "@/lib/ai";
import { cleanUrl, clock, compact, due, forInput, shortDate } from "@/lib/format";
import { KINDS, platformIds, PLATFORMS, STATUSES } from "@/lib/platforms";
import { store, useAction, useList } from "@/lib/store";
import type { ContentItem, ContentKind, ContentStatus, PlatformId } from "@/lib/types";
import { cn } from "@/lib/utils";

const when = (c: ContentItem) => (c.status === "published" ? c.published_at : c.scheduled_for);
const COUNTS = ["views", "likes", "comments", "shares", "saves"] as const;

function Editor({ item, ownerId, readOnly, onClose }: { item: Partial<ContentItem>; ownerId: string; readOnly: boolean; onClose: () => void }) {
  const { run, busy } = useAction();
  const ai = useAi();
  const [f, setF] = useState({
    title: item.title || "", platform: item.platform || ("instagram" as PlatformId), kind: item.kind || ("reel" as ContentKind), status: item.status || ("idea" as ContentStatus),
    caption: item.caption || "", url: item.url || "", when: forInput(when(item as ContentItem) || null, true),
    views: String(item.views ?? ""), likes: String(item.likes ?? ""), comments: String(item.comments ?? ""), shares: String(item.shares ?? ""), saves: String(item.saves ?? ""),
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const live = f.status === "published";
  const locked = readOnly || item.source === "api";
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = cleanUrl(f.url);
    if (f.url.trim() && !url) return void toast.error("That link does not look right.");
    const date = f.when ? new Date(f.when).toISOString() : null;
    if (live && date && Date.parse(date) > Date.now()) return void toast.error("A published post needs a date in the past.");
    const row: Partial<ContentItem> = {
      title: f.title.trim(), platform: f.platform, kind: f.kind, status: f.status, caption: f.caption.trim() || null, url,
      scheduled_for: live ? item.scheduled_for ?? null : date, published_at: live ? date || new Date().toISOString() : null,
      ...Object.fromEntries(COUNTS.map((k) => [k, live ? Math.max(0, Math.round(Number(f[k]) || 0)) : 0])),
    };
    if (await run(() => (item.id ? store().update("content_items", { id: item.id }, row) : store().insert("content_items", { user_id: ownerId, ...row })), item.id ? "Saved" : "Added")) onClose();
  };
  return (
    <Modal open onClose={onClose} wide title={item.id ? "Post details" : "Add content"} note={item.source === "api" ? `This came from ${PLATFORMS[item.platform!].name}, so its numbers update on their own.` : "Yukt plans your posts and keeps the numbers. You publish from the platform's own app."}>
      <form onSubmit={save} className="space-y-4">
        <fieldset disabled={locked} className="space-y-4">
          <Field label="Title">{(id) => <Input id={id} required maxLength={200} value={f.title} onChange={set("title")} />}</Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Platform">{(id) => <select id={id} className="native-select" value={f.platform} onChange={set("platform")}>{platformIds.map((p) => <option key={p} value={p}>{PLATFORMS[p].name}</option>)}</select>}</Field>
            <Field label="Format">{(id) => <select id={id} className="native-select" value={f.kind} onChange={set("kind")}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
            <Field label="Stage">{(id) => <select id={id} className="native-select" value={f.status} onChange={set("status")}>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
          </div>
          <Field label={live ? "Published on" : "Planned for"}>{(id) => <Input id={id} type="datetime-local" required={f.status === "scheduled"} value={f.when} onChange={set("when")} />}</Field>
          <Field label="Caption or script">{(id) => <Textarea id={id} rows={5} maxLength={5000} value={f.caption} onChange={set("caption")} />}</Field>
          <Field label="Link">{(id) => <Input id={id} maxLength={1000} value={f.url} onChange={set("url")} placeholder={live ? "Link to the post" : "Link to the draft or reference"} />}</Field>
          {live && <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{COUNTS.map((k) => <Field key={k} label={k[0].toUpperCase() + k.slice(1)}>{(id) => <Input id={id} type="number" inputMode="numeric" min={0} value={f[k]} onChange={set(k)} />}</Field>)}</div>}
        </fieldset>
        {!locked && (
          <div className="rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">Need a caption?</p><Button type="button" size="sm" variant="outline" disabled={!f.title.trim() || ai.running} onClick={() => ai.run("caption", { post: f.title, platform: PLATFORMS[f.platform].name, format: KINDS[f.kind], notes: f.caption })}><Sparkles className="text-primary" />Write with AI</Button></div>
            {(ai.text || ai.error || ai.running) && <div className="mt-3 border-t pt-3"><Answer ai={ai} waiting="Writing" /></div>}
          </div>
        )}
        <div className="flex items-center gap-2">
          {!locked && <Submit busy={busy}>{item.id ? "Save changes" : "Add content"}</Submit>}
          {item.id && !readOnly && (item.source !== "api" || !item.account_id) && <Button type="button" variant="ghost" className="text-destructive" disabled={busy} onClick={async () => { if (await run(() => store().remove("content_items", item.id!), "Deleted")) onClose(); }}><Trash2 />Delete</Button>}
          {item.url && <Button asChild variant="ghost" className="ml-auto"><a href={item.url} target="_blank" rel="noreferrer"><ExternalLink />Open</a></Button>}
        </div>
      </form>
    </Modal>
  );
}

function Calendar({ items, onPick, onDay }: { items: ContentItem[]; onPick: (c: ContentItem) => void; onDay?: (d: Date) => void }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const lead = (month.getDay() + 6) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - lead + 1));
  const on = (d: Date) => items.filter((c) => when(c) && new Date(when(c)!).toDateString() === d.toDateString());
  const today = new Date().toDateString();
  return (
    <div className="panel p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2"><h2 className="flex-1 text-lg font-semibold">{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2><Button variant="outline" size="icon" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft /></Button><Button variant="outline" size="icon" aria-label="Next month" onClick={() => move(1)}><ChevronRight /></Button></div>
      <div className="hidden grid-cols-7 overflow-hidden rounded-lg border md:grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="border-b bg-muted px-2 py-1.5 text-sm text-muted-foreground">{d}</div>)}
        {cells.map((d, i) => (
          <div key={i} className={cn("group min-h-[104px] min-w-0 border-b border-r p-1.5 [&:nth-child(7n)]:border-r-0", d.getMonth() !== month.getMonth() && "bg-muted/50 text-muted-foreground")}>
            <div className="flex items-center justify-between">
              <span className={cn("grid h-6 min-w-6 place-items-center rounded-full px-1 text-sm", d.toDateString() === today && "bg-primary font-semibold text-primary-foreground")}>{d.getDate()}</span>
              {onDay && <button className="rounded p-1 opacity-0 hover:bg-accent focus-visible:opacity-100 group-hover:opacity-100" aria-label={`Add content on ${shortDate(d)}`} onClick={() => onDay(d)}><Plus className="h-3.5 w-3.5" /></button>}
            </div>
            <div className="mt-1 space-y-1">{on(d).map((c) => <button key={c.id} onClick={() => onPick(c)} title={c.title} className={cn("flex w-full items-center gap-1.5 rounded px-1 py-1 text-left text-xs hover:bg-accent focus-visible:ring-inset", c.status === "published" ? "text-muted-foreground" : "bg-primary/10 font-medium")}><PlatformIcon id={c.platform} size={16} className="rounded" /><span className="truncate">{c.title}</span></button>)}</div>
          </div>
        ))}
      </div>
      <ul className="divide-y md:hidden">
        {cells.filter((d) => d.getMonth() === month.getMonth() && on(d).length).map((d) => <li key={d.getDate()} className="flex gap-4 py-3"><span className="w-14 shrink-0 text-sm font-medium">{d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}</span><div className="min-w-0 flex-1 space-y-2">{on(d).map((c) => <button key={c.id} onClick={() => onPick(c)} className="flex w-full items-center gap-2 text-left"><PlatformIcon id={c.platform} size={22} className="rounded" /><span className="truncate">{c.title}</span></button>)}</div></li>)}
        {!cells.some((d) => d.getMonth() === month.getMonth() && on(d).length) && <li className="py-8 text-center text-muted-foreground">Nothing this month.</li>}
      </ul>
    </div>
  );
}

export default function Content() {
  const { ownerId, canEdit } = useWorkspace();
  const { rows, loading, error } = useList("content_items", { eq: { user_id: ownerId }, order: ["created_at", "desc"] });
  const [view, setView] = useState<"board" | "calendar">("board");
  const [editing, setEditing] = useState<Partial<ContentItem> | null>(null);
  const lanes = useMemo(() => (Object.keys(STATUSES) as ContentStatus[]).map((s) => ({ s, items: rows.filter((c) => c.status === s).sort((a, b) => (s === "published" ? 1 : -1) * ((when(b) || "9").localeCompare(when(a) || "9"))) })), [rows]);
  if (loading) return <Loading />;
  if (error) return <Problem error={error} />;
  return (
    <>
      <PageHeader title="Content" note="Ideas, drafts and posts for every platform.">
        <Segmented label="View" value={view} onChange={setView} options={[["board", "Board"], ["calendar", "Calendar"]]} />
        {canEdit && <Button onClick={() => setEditing({})}><Plus />Add content</Button>}
      </PageHeader>
      {!rows.length ? (
        <div className="panel"><Empty icon={CalendarDays} title="Nothing here yet" action={canEdit && <Button onClick={() => setEditing({})}>Add your first idea</Button>}>Start with an idea, or add a post you already published to begin tracking it.</Empty></div>
      ) : view === "calendar" ? (
        <Calendar items={rows} onPick={setEditing} onDay={canEdit ? (d) => { d.setHours(19); setEditing({ status: "scheduled", scheduled_for: d.toISOString() }); } : undefined} />
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-4">
          {lanes.map(({ s, items }) => (
            <section key={s} aria-label={STATUSES[s]} className="min-w-0">
              <h2 className="mb-3 flex items-baseline gap-2 border-b-2 border-foreground/80 pb-2 font-semibold">{STATUSES[s]}<span className="font-body text-sm font-normal text-muted-foreground">{items.length}</span></h2>
              <ul className="space-y-2.5">
                {items.slice(0, 8).map((c) => (
                  <li key={c.id}>
                    <button onClick={() => setEditing(c)} className="panel flex w-full items-start gap-3 p-3.5 text-left transition-colors hover:border-input">
                      <PlatformIcon id={c.platform} />
                      <span className="min-w-0"><span className="block font-medium leading-snug">{c.title}</span><span className="mt-1 block text-sm text-muted-foreground">{KINDS[c.kind]}{s === "published" ? `, ${shortDate(c.published_at!)}, ${compact(c.views)} views` : c.scheduled_for ? `, ${due(c.scheduled_for)} at ${clock(c.scheduled_for)}` : ""}</span></span>
                    </button>
                  </li>
                ))}
                {!items.length && <li className="py-3 text-sm text-muted-foreground">{{ idea: "Write down the next one.", draft: "Nothing in progress.", scheduled: "Give a draft a date.", published: "Nothing published yet." }[s]}</li>}
                {items.length > 8 && <li className="text-sm text-muted-foreground">{items.length - 8} older posts are in Analytics.</li>}
              </ul>
            </section>
          ))}
        </div>
      )}
      {editing && <Editor item={editing} ownerId={ownerId} readOnly={!canEdit} onClose={() => setEditing(null)} />}
    </>
  );
}
