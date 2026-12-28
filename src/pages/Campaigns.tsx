import { Megaphone, Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Answer } from "@/components/app/Answer";
import { Empty, Field, Loading, Modal, PageHeader, Problem, Segmented, Submit, Tag } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useAi } from "@/lib/ai";
import { due, forInput, inr } from "@/lib/format";
import { CAMPAIGN_STATUS, NICHES } from "@/lib/platforms";
import { store, useAction, useList } from "@/lib/store";
import type { Campaign } from "@/lib/types";

const FORMATS = ["Instagram Reel", "YouTube Short", "YouTube video", "Instagram post", "Facebook video", "LinkedIn post", "WhatsApp status", "Several formats"];

export function CampaignForm({ campaign, brandId, onClose }: { campaign?: Campaign; brandId: string; onClose: () => void }) {
  const { run, busy } = useAction();
  const ai = useAi();
  const [f, setF] = useState({
    title: campaign?.title || "", niche: campaign?.niche || "", format: campaign?.content_format || FORMATS[0], budget: campaign ? String(campaign.total_budget) : "",
    deadline: forInput(campaign?.deadline || null), description: campaign?.description || "", guidelines: campaign?.guidelines || "",
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal open wide onClose={onClose} title={campaign ? "Edit campaign" : "New campaign"} note="Creators and managers see this in Campaigns and can apply.">
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const row: Partial<Campaign> = { title: f.title.trim(), niche: f.niche || null, content_format: f.format, total_budget: Math.round(Number(f.budget)), deadline: f.deadline ? new Date(`${f.deadline}T23:59`).toISOString() : null, description: f.description.trim() || null, guidelines: f.guidelines.trim() || null };
        if (await run(() => (campaign ? store().update("campaigns", { id: campaign.id }, row) : store().insert("campaigns", { ...row, brand_id: brandId, status: "active" })), campaign ? "Saved" : "Campaign is open")) onClose();
      }}>
        <Field label="Campaign name">{(id) => <Input id={id} required maxLength={120} value={f.title} onChange={set("title")} />}</Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Topic">{(id) => <select id={id} className="native-select" value={f.niche} onChange={set("niche")}><option value="">Any</option>{NICHES.map((n) => <option key={n}>{n}</option>)}</select>}</Field>
          <Field label="Format">{(id) => <select id={id} className="native-select" value={f.format} onChange={set("format")}>{FORMATS.map((n) => <option key={n}>{n}</option>)}</select>}</Field>
          <Field label="Total budget (₹)">{(id) => <Input id={id} type="number" inputMode="numeric" required min={0} max={1000000000} value={f.budget} onChange={set("budget")} />}</Field>
          <Field label="Finish by">{(id) => <Input id={id} type="date" value={f.deadline} onChange={set("deadline")} />}</Field>
        </div>
        <Field label="What is it about?">{(id) => <Textarea id={id} required rows={3} maxLength={3000} value={f.description} onChange={set("description")} />}</Field>
        <Field label="Brief and rules" hint="Creators see this, and it becomes the terms of the contract.">{(id) => <Textarea id={id} rows={6} maxLength={6000} value={f.guidelines} onChange={set("guidelines")} />}</Field>
        <div className="rounded-lg border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">Let AI write the brief</p><Button type="button" size="sm" variant="outline" disabled={!f.title.trim() || !f.description.trim() || ai.running} onClick={() => ai.run("brief", { campaign: f.title, about: f.description, topic: f.niche, format: f.format, budget_rupees: f.budget, deadline: f.deadline, rules: f.guidelines })}><Sparkles className="text-primary" />Write it</Button></div>
          {ai.text || ai.error || ai.running ? <div className="mt-3 border-t pt-3"><Answer ai={ai} waiting="Writing" />{ai.text && !ai.running && <Button type="button" size="sm" className="mt-3" onClick={() => setF({ ...f, guidelines: ai.text.slice(0, 6000) })}>Use as the brief</Button>}</div> : <p className="mt-1 text-sm text-muted-foreground">Fill in the name and what it is about first.</p>}
        </div>
        <Submit busy={busy}>{campaign ? "Save changes" : "Open campaign"}</Submit>
      </form>
    </Modal>
  );
}

function List({ rows, brands, tag }: { rows: Campaign[]; brands: Map<string, string>; tag?: (c: Campaign) => React.ReactNode }) {
  return (
    <ul className="panel divide-y">
      {rows.map((c) => (
        <li key={c.id}>
          <Link to={`/dashboard/campaigns/${c.id}`} className="group grid gap-x-6 gap-y-2 p-5 focus-visible:ring-inset sm:grid-cols-[1fr_auto]">
            <div className="min-w-0"><h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold group-hover:text-primary">{c.title}{tag?.(c)}</h2><p className="mt-0.5 line-clamp-2 max-w-2xl text-muted-foreground">{c.description}</p><p className="mt-2 text-sm text-muted-foreground">{[brands.get(c.brand_id), c.niche, c.content_format].filter(Boolean).join(", ")}</p></div>
            <div className="sm:text-right"><p className="font-heading text-xl font-semibold">{inr(c.total_budget)}</p>{c.deadline && <p className="text-sm text-muted-foreground">Finish {/^\d/.test(due(c.deadline)) ? `by ${due(c.deadline)}` : due(c.deadline)}</p>}</div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Campaigns() {
  const { profile } = useAuth();
  const go = useNavigate();
  const brand = profile!.role === "brand";
  const [tab, setTab] = useState<"find" | "mine">(brand ? "mine" : "find");
  const [adding, setAdding] = useState(false);
  const [niche, setNiche] = useState("");
  const open = useList("campaigns", { eq: { status: "active", ...(niche && { niche }) }, order: ["created_at", "desc"], limit: 100 });
  const { rows: own, loading } = useList("campaigns", { eq: { brand_id: profile!.id }, order: ["created_at", "desc"] }, brand);
  const { rows: applied } = useList("campaign_applications", { eq: { creator_id: profile!.id } }, !brand);
  const { rows: joined } = useList("campaigns", { in: ["id", applied.map((a) => a.campaign_id)] });
  const { rows: waiting } = useList("campaign_applications", { in: ["campaign_id", own.map((c) => c.id)], eq: { status: "pending" } });
  const all = [...open.rows, ...joined];
  const { rows: people } = useList("profiles", { in: ["id", [...new Set(all.map((c) => c.brand_id))]] });
  const brands = new Map(people.map((p) => [p.id, p.name]));
  const mine = brand ? own : joined;
  const find = open.rows.filter((c) => c.brand_id !== profile!.id);
  if (open.loading || loading) return <Loading />;
  if (open.error) return <Problem error={open.error} />;
  return (
    <>
      <PageHeader title="Campaigns" note={brand ? "Post the work, compare who applies, choose who to hire." : "Paid work from brands. Apply with a short pitch and your rate."}>
        <Segmented label="Show" value={tab} onChange={setTab} options={[["find", brand ? "All open" : "Find work"], ["mine", brand ? "Your campaigns" : "You applied"]]} />
        {brand && <Button onClick={() => setAdding(true)}><Plus />New campaign</Button>}
      </PageHeader>
      {tab === "find" ? (
        <>
          <div className="mb-4 w-48"><select aria-label="Topic" className="native-select" value={niche} onChange={(e) => setNiche(e.target.value)}><option value="">Any topic</option>{NICHES.map((n) => <option key={n}>{n}</option>)}</select></div>
          {find.length ? <List rows={find} brands={brands} tag={(c) => applied.some((a) => a.campaign_id === c.id) && <Tag tone="brand">Applied</Tag>} /> : <div className="panel"><Empty icon={Megaphone} title={niche ? `No open ${niche.toLowerCase()} campaigns` : "No open campaigns right now"} action={<Button variant="outline" onClick={() => go("/dashboard/discover")}>Find brands to message</Button>}>New ones show up here the moment a brand opens them.</Empty></div>}
        </>
      ) : mine.length ? (
        <List rows={mine} brands={brands} tag={(c) => {
          if (!brand) {
            const a = applied.find((x) => x.campaign_id === c.id)!;
            return <Tag tone={a.status === "accepted" ? "good" : a.status === "declined" ? "neutral" : "wait"}>{{ pending: "Waiting for the brand", accepted: "You are in", declined: "Not this time" }[a.status]}</Tag>;
          }
          const n = waiting.filter((a) => a.campaign_id === c.id).length;
          return <><Tag tone={c.status === "active" ? "good" : "neutral"}>{CAMPAIGN_STATUS[c.status]}</Tag>{n > 0 && <Tag tone="wait">{n} to decide</Tag>}</>;
        }} />
      ) : (
        <div className="panel"><Empty icon={Megaphone} title={brand ? "You have not posted a campaign" : "You have not applied yet"} action={brand ? <Button onClick={() => setAdding(true)}>Post your first campaign</Button> : <Button onClick={() => setTab("find")}>Find work</Button>}>{brand ? "Say what you need and what you pay. Creators apply with a pitch and a rate." : "Your applications and their answers are kept here."}</Empty></div>
      )}
      {adding && <CampaignForm brandId={profile!.id} onClose={() => { setAdding(false); setTab("mine"); }} />}
    </>
  );
}
