import { Check, CircleAlert, Save, Sparkles, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Answer, copy } from "@/components/app/Answer";
import { PackMaker } from "@/components/app/PackMaker";
import { Field, PageHeader, Panel, Submit, Tag } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/AuthContext";
import { shaped, useAi, type AiInput, type Review } from "@/lib/ai";
import { KINDS, PLATFORMS, platformIds } from "@/lib/platforms";
import { store, useAction } from "@/lib/store";
import { summary } from "@/lib/summary";
import type { ContentKind, PlatformId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FormField { key: string; label: string; long?: boolean; options?: string[]; placeholder?: string; optional?: boolean }
interface Tool { id: string; name: string; blurb: string; button: string; waiting: string; fields: FormField[]; ownNumbers?: boolean }
const posting = platformIds.filter((p) => p !== "other").map((p) => PLATFORMS[p].name);
const formats = Object.values(KINDS);
const TOOLS: Tool[] = [
  { id: "script", name: "Script", blurb: "Turn a brief or a rough script into one people watch to the end.", button: "Write the script", waiting: "Writing your script", fields: [
    { key: "script", label: "Your script or brief", long: true, placeholder: "Paste what the brand sent, or your own rough notes" },
    { key: "language", label: "Language", options: ["Hinglish", "Hindi", "English"] }, { key: "spice", label: "Tone", options: ["mild", "medium", "fiery"] },
    { key: "length", label: "Length", options: ["15 seconds", "30 seconds", "60 seconds", "3 minutes", "10 minutes"] }] },
  { id: "ideas", name: "Ideas", blurb: "Eight ideas built on what already worked for you.", button: "Suggest ideas", waiting: "Looking at your best posts", ownNumbers: true, fields: [
    { key: "niche", label: "What do you talk about?" }, { key: "platform", label: "Platform", options: posting },
    { key: "goal", label: "Goal", options: ["More views", "More followers", "More comments", "More sales", "Attract brands"] }, { key: "notes", label: "Anything to include or avoid", long: true, optional: true }] },
  { id: "caption", name: "Caption", blurb: "Three captions, hashtags and a first comment.", button: "Write captions", waiting: "Writing captions", fields: [
    { key: "post", label: "What is the post about?", long: true }, { key: "platform", label: "Platform", options: posting }, { key: "format", label: "Format", options: formats },
    { key: "sponsored", label: "Paid partnership?", options: ["No", "Yes"] }] },
  { id: "repurpose", name: "Repurpose", blurb: "One piece of content, rewritten for every platform you use.", button: "Make versions", waiting: "Rewriting for each platform", fields: [
    { key: "content", label: "Script, caption or transcript", long: true }, { key: "platforms", label: "Platforms", placeholder: "Reels, YouTube Shorts, LinkedIn, WhatsApp" }] },
  { id: "brief", name: "Brand brief", blurb: "A clear brief a creator can start from today.", button: "Write the brief", waiting: "Writing the brief", fields: [
    { key: "product", label: "Product and what makes it different", long: true }, { key: "audience", label: "Who is it for?" }, { key: "budget", label: "Budget", optional: true }, { key: "deadline", label: "Deadline", optional: true }, { key: "rules", label: "Must say, must not say", long: true, optional: true }] },
];

function Fields({ fields, values, set }: { fields: FormField[]; values: Record<string, string>; set: (k: string, v: string) => void }) {
  return fields.map((f) => (
    <Field key={f.key} label={f.optional ? `${f.label} (optional)` : f.label}>
      {(id) => {
        const p = { id, required: !f.optional, value: values[f.key] ?? "", placeholder: f.placeholder, onChange: (e: { target: { value: string } }) => set(f.key, e.target.value) };
        return f.options ? <select id={id} className="native-select" value={values[f.key] ?? f.options[0]} onChange={p.onChange}>{f.options.map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}</select>
          : f.long ? <Textarea {...p} rows={5} maxLength={12000} /> : <Input {...p} maxLength={300} />;
      }}
    </Field>
  ));
}

function Writer({ tool }: { tool: Tool }) {
  const { ownerId, owner, canEdit } = useWorkspace();
  const ai = useAi();
  const { run, busy } = useAction();
  const [values, setValues] = useState<Record<string, string>>(tool.id === "ideas" ? { niche: owner.niches.join(", ") } : {});
  const input = (): AiInput => Object.fromEntries(tool.fields.map((f) => [f.key, values[f.key] ?? f.options?.[0] ?? ""]));
  const save = () => {
    const i = input();
    const platform = (platformIds.find((p) => PLATFORMS[p].name === i.platform) || "instagram") as PlatformId;
    const kind = (Object.keys(KINDS).find((k) => KINDS[k as ContentKind] === i.format) || (platform === "youtube" ? "video" : "reel")) as ContentKind;
    const title = String(i.post || i.script || i.content || i.product || `${tool.name} for ${i.niche}`).split("\n")[0].slice(0, 80);
    return run(() => store().insert("content_items", { user_id: ownerId, title, platform, kind, status: tool.id === "ideas" ? "idea" : "draft", caption: ai.text.slice(0, 5000) }), "Saved in Content");
  };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.35fr]">
      <Panel>
        <h2 className="text-xl font-semibold">{tool.name}</h2><p className="mb-5 mt-1 text-muted-foreground">{tool.blurb}</p>
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); void ai.run(tool.id, { ...input(), ...(tool.ownNumbers && { past_posts: await summary(ownerId, false).catch(() => null) }) }); }}>
          <Fields fields={tool.fields} values={values} set={(k, v) => setValues({ ...values, [k]: v })} />
          <Submit busy={ai.running} className="w-full">{!ai.running && <Sparkles />}{ai.running ? "Working" : tool.button}</Submit>
        </form>
      </Panel>
      <Panel className="min-h-[18rem]">
        {ai.text || ai.running || ai.error ? <><Answer ai={ai} waiting={tool.waiting} />{ai.text && !ai.running && canEdit && <Button size="sm" className="mt-3" disabled={busy} onClick={save}><Save />Save in Content</Button>}</> : <div className="grid min-h-[15rem] place-items-center text-center text-muted-foreground"><p className="max-w-xs">Your {tool.name.toLowerCase()} appears here. You can save it straight to your content board.</p></div>}
      </Panel>
    </div>
  );
}

const MARKS = { pass: [Check, "text-success", "Fine"], warn: [TriangleAlert, "text-warning", "Look at this"], fail: [CircleAlert, "text-destructive", "Fix this"] } as const;
function Checker() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Review | null>(null);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.35fr]">
      <Panel>
        <h2 className="text-xl font-semibold">Pre-post check</h2><p className="mb-5 mt-1 text-muted-foreground">Compare a paid post with the brand's rules before it goes live.</p>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setError(""); setResult(null);
          try { setResult(await shaped("review", values)); } catch (x) { setError(x instanceof Error ? x.message : "The check did not finish. Try again."); } finally { setBusy(false); }
        }}>
          <Fields values={values} set={(k, v) => setValues({ ...values, [k]: v })} fields={[{ key: "requirements", label: "What the brand asked for", long: true, placeholder: "Mention the brand name, use the code, no medical claims" }, { key: "caption", label: "Your caption", long: true }, { key: "script", label: "Script or transcript", long: true, optional: true }]} />
          <Submit busy={busy} className="w-full">{busy ? "Checking" : "Check my post"}</Submit>
        </form>
      </Panel>
      <Panel className="min-h-[18rem]">
        <div aria-live="polite">
          {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          {!result && !error && <div className="grid min-h-[15rem] place-items-center text-center text-muted-foreground"><p className="max-w-xs">{busy ? "Reading your post against the rules…" : "The check reads your words, not your video. It tells you what to look at yourself."}</p></div>}
          {result && (
            <div className="space-y-6">
              <div><Tag tone={result.verdict === "ready" ? "good" : "bad"}>{result.verdict === "ready" ? "Ready to post" : "Needs changes"}</Tag><p className="mt-2 text-lg">{result.summary}</p></div>
              <ul className="divide-y border-y">{result.checks.map((c, i) => { const [Icon, tone, word] = MARKS[c.status]; return <li key={i} className="flex gap-3 py-3"><Icon className={cn("mt-0.5 h-5 w-5 shrink-0", tone)} aria-label={word} /><div><p className="font-medium">{c.label}</p><p className="text-muted-foreground">{c.note}</p></div></li>; })}</ul>
              {result.check_yourself.length > 0 && <div><h3 className="font-semibold">Check these yourself</h3><ul className="mt-2 list-disc space-y-1 pl-5">{result.check_yourself.map((x) => <li key={x}>{x}</li>)}</ul></div>}
              {result.suggested_caption && <div><h3 className="font-semibold">Suggested caption</h3><p className="mt-2 whitespace-pre-line rounded-lg bg-muted p-4">{result.suggested_caption}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => copy(result.suggested_caption)}>Copy caption</Button></div>}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

export default function Studio() {
  const { owner } = useWorkspace();
  const [tab, setTab] = useState(owner.role === "brand" ? "brief" : "pack");
  const tool = TOOLS.find((t) => t.id === tab);
  return (
    <>
      <PageHeader title="AI studio" note="From one idea to a post on your calendar. You get 25 requests a day." />
      <div role="group" aria-label="Tool" className="mb-6 flex gap-6 overflow-x-auto border-b">
        {[["pack", "Post pack"], ...TOOLS.map((t) => [t.id, t.name]), ["review", "Pre-post check"]].map(([id, name]) => <button key={id} aria-pressed={id === tab} onClick={() => setTab(id)} className={cn("-mb-px whitespace-nowrap border-b-2 pb-3 pt-1 font-medium transition-colors focus-visible:ring-inset", id === tab ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{name}</button>)}
      </div>
      {tool ? <Writer key={tool.id} tool={tool} /> : tab === "pack" ? <PackMaker /> : <Checker />}
    </>
  );
}
