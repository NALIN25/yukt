import { CalendarPlus, Copy, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/AuthContext";
import { addPost, inDays } from "@/lib/acts";
import { reason, shaped, type Pack } from "@/lib/ai";
import { PLATFORMS } from "@/lib/platforms";
import { useAction } from "@/lib/store";
import { summary } from "@/lib/summary";
import type { ContentKind, PlatformId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { copy } from "./Answer";
import { Field, Panel, Submit } from "./bits";

const FORMATS: [string, PlatformId, ContentKind][] = [
  ["Instagram Reel", "instagram", "reel"], ["YouTube Short", "youtube", "short"], ["YouTube video", "youtube", "video"], ["Facebook video", "facebook", "video"], ["LinkedIn post", "linkedin", "post"],
];
const grab = async (text: string) => { if (await copy(text)) toast.success("Copied"); };

/** One idea in, a post ready to film out: hooks, shots, caption, tags and a date. */
export function PackMaker() {
  const { ownerId, canEdit } = useWorkspace();
  const { run, busy } = useAction();
  const [f, setF] = useState({ idea: "", format: "0", language: "Hinglish", length: "30 seconds", product: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [pack, setPack] = useState<Pack | null>(null);
  const [made, setMade] = useState(FORMATS[0]);
  const [hook, setHook] = useState(0);
  const [day, setDay] = useState(inDays(2));
  const make = async (e: React.FormEvent) => {
    e.preventDefault();
    const format = FORMATS[Number(f.format)];
    setWorking(true);
    setError("");
    try {
      const account = await summary(ownerId, false).catch(() => null);
      setPack(await shaped("pack", { idea: f.idea, format: format[0], language: f.language, length: f.length, paid_product: f.product, best_posts: account?.best_posts }));
      setMade(format);
      setHook(0);
    } catch (x) {
      setError(reason(x));
    } finally {
      setWorking(false);
    }
  };
  const script = pack && [`Hook: ${pack.hooks[hook]}`, ...pack.script.map((s) => `${s.time}\nShot: ${s.shot}\nSay: ${s.say}${s.screen && `\nOn screen: ${s.screen}`}`)].join("\n\n");
  const caption = pack && `${pack.caption}\n\n${pack.hashtags.join(" ")}`;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.7fr]">
      <Panel>
        <h2 className="text-xl font-semibold">Post pack</h2><p className="mb-5 mt-1 text-muted-foreground">Give it one idea. Get the hooks, shots, words, caption and tags, ready to film.</p>
        <form className="space-y-4" onSubmit={make}>
          <Field label="Your idea">{(id) => <Textarea id={id} required rows={3} maxLength={3000} value={f.idea} onChange={set("idea")} placeholder="How nani washes out hair oil without ten shampoos" />}</Field>
          <Field label="Where will it go?">{(id) => <select id={id} className="native-select" value={f.format} onChange={set("format")}>{FORMATS.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select>}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Language">{(id) => <select id={id} className="native-select" value={f.language} onChange={set("language")}>{["Hinglish", "Hindi", "English"].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
            <Field label="Length">{(id) => <select id={id} className="native-select" value={f.length} onChange={set("length")}>{["15 seconds", "30 seconds", "60 seconds", "3 minutes", "8 minutes"].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
          </div>
          <Field label="Paid product (optional)">{(id) => <Input id={id} maxLength={300} value={f.product} onChange={set("product")} placeholder="Leave empty if no brand is paying" />}</Field>
          <Submit busy={working} className="w-full">{!working && <Sparkles />}{working ? "Putting it together" : "Make the post pack"}</Submit>
        </form>
      </Panel>
      <Panel className="min-h-[20rem]">
        <div aria-live="polite" aria-busy={working}>
          {error && <p role="alert" className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          {!pack && !error && <div className="grid min-h-[17rem] place-items-center text-center text-muted-foreground"><p className={cn("max-w-xs", working && "animate-pulse")}>{working ? "Writing hooks, then shots, then the caption…" : "Your shot list and caption appear here, with a button to put the post on your calendar."}</p></div>}
          {pack && (
            <div className={cn("settle space-y-7 transition-opacity", working && "opacity-40")}>
              <div><h2 className="text-2xl font-semibold">{pack.title}</h2><p className="mt-1 text-muted-foreground">Cover text: {pack.cover}</p></div>
              <fieldset><legend className="mb-2 font-semibold">Pick a hook</legend>
                <div className="space-y-2">{pack.hooks.map((h, i) => <label key={i} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors", i === hook && "border-primary bg-primary/5")}><input type="radio" name="hook" className="accent-primary" checked={i === hook} onChange={() => setHook(i)} />{h}</label>)}</div>
              </fieldset>
              <div>
                <div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">Shots</h3><Button size="sm" variant="ghost" onClick={() => grab(script!)}><Copy />Copy script</Button></div>
                <ol className="divide-y border-y">
                  {pack.script.map((s, i) => <li key={i} className="grid gap-x-5 gap-y-1 py-3 sm:grid-cols-[4.5rem_1fr_1.2fr]"><span className="font-medium tabular-nums text-primary">{s.time}</span><span className="text-muted-foreground">{s.shot}</span><span>{s.say}{s.screen && <span className="mt-1 block text-sm text-muted-foreground">On screen: {s.screen}</span>}</span></li>)}
                </ol>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">Caption</h3><Button size="sm" variant="ghost" onClick={() => grab(caption!)}><Copy />Copy caption</Button></div>
                <p className="whitespace-pre-line rounded-lg bg-muted p-4">{caption}</p><p className="mt-3"><span className="font-medium">First comment:</span> {pack.reply}</p>
              </div>
              {canEdit && (
                <div className="flex flex-wrap items-end gap-3 border-t pt-5">
                  <Field label="Post on">{(id) => <Input id={id} type="date" min={inDays(0)} value={day} onChange={(e) => setDay(e.target.value)} />}</Field>
                  <Button disabled={busy || !day} onClick={() => run(() => addPost(ownerId, { title: pack.title.slice(0, 200), platform: made[1], kind: made[2], date: day, caption: `${caption}\n\n${script}`.slice(0, 5000) }), `On your calendar for ${PLATFORMS[made[1]].name}`)}><CalendarPlus />Add to calendar</Button>
                  <span className="text-sm text-muted-foreground">AI can be wrong. Read it before you film.</span>
                </div>
              )}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
