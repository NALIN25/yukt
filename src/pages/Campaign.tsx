import { ArrowLeft, MessageCircle, Pencil, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useParams } from "react-router-dom";
import { Empty, Face, Field, Loading, Panel, Problem, Submit, Tag, useTitle } from "@/components/app/bits";
import { useMessage } from "@/components/app/people";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useAi } from "@/lib/ai";
import { ago, inr, longDate } from "@/lib/format";
import { CAMPAIGN_STATUS } from "@/lib/platforms";
import { sum } from "@/lib/stats";
import { store, useAction, useList } from "@/lib/store";
import type { Campaign as Row, Stage } from "@/lib/types";
import { CampaignForm } from "./Campaigns";

const STAGES: Record<Stage, string> = { scripting: "Script", editing: "Edit", review: "Brand review", live: "Live" };

function Apply({ campaign }: { campaign: Row }) {
  const { profile } = useAuth();
  const { run, busy } = useAction();
  const ai = useAi();
  const [pitch, setPitch] = useState("");
  const [rate, setRate] = useState(profile!.rate_from ? String(profile!.rate_from) : "");
  useEffect(() => { if (ai.text) setPitch(ai.text); }, [ai.text]);
  return (
    <Panel title="Apply">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(() => store().insert("campaign_applications", { campaign_id: campaign.id, creator_id: profile!.id, pitch: pitch.trim(), rate: Math.round(Number(rate)) }), "Application sent"); }}>
        <Field label="Why you?">{(id) => <Textarea id={id} required rows={6} maxLength={3000} value={pitch} onChange={(e) => setPitch(e.target.value)} placeholder="One idea, and why your audience fits" />}</Field>
        {ai.error && <p role="alert" className="text-sm text-destructive">{ai.error}</p>}
        <Button type="button" size="sm" variant="outline" disabled={ai.running} onClick={() => ai.run("pitch", { from: { name: profile!.name, about: profile!.headline, bio: profile!.bio, topics: profile!.niches }, campaign: { title: campaign.title, about: campaign.description, format: campaign.content_format, brief: campaign.guidelines }, notes: pitch })}><Sparkles className="text-primary" />{ai.running ? "Writing…" : "Draft with AI"}</Button>
        <Field label="Your rate for this work (₹)" hint="If you are accepted, this becomes the contract amount: 30% after the script, 70% once it is live.">{(id) => <Input id={id} type="number" inputMode="numeric" min={1} max={100000000} required value={rate} onChange={(e) => setRate(e.target.value)} />}</Field>
        <Submit busy={busy || ai.running} className="w-full">Send application</Submit>
      </form>
    </Panel>
  );
}

export default function Campaign() {
  const { id } = useParams();
  const { profile } = useAuth();
  const { run, busy } = useAction();
  const { open } = useMessage();
  const [editing, setEditing] = useState(false);
  const { rows: [c], loading, error } = useList("campaigns", { eq: { id } });
  const { rows: applications } = useList("campaign_applications", { eq: { campaign_id: id }, order: ["created_at", "desc"] });
  const { rows: crew } = useList("campaign_creators", { eq: { campaign_id: id } });
  const { rows: people } = useList("profiles", { in: ["id", [...new Set([...(c ? [c.brand_id] : []), ...applications.map((a) => a.creator_id), ...crew.map((x) => x.creator_id)])]] });
  useTitle(c?.title || "Campaign");
  if (loading) return <Loading />;
  if (error) return <Problem error={error} />;
  if (!c) return <Empty title="This campaign is not open" action={<Button asChild variant="outline"><Link to="/dashboard/campaigns">All campaigns</Link></Button>} />;
  const who = (pid: string) => people.find((p) => p.id === pid);
  const own = c.brand_id === profile!.id;
  const brand = who(c.brand_id);
  const mine = applications.find((a) => a.creator_id === profile!.id);
  const pending = applications.filter((a) => a.status === "pending");
  const visible = own ? crew : crew.filter((x) => x.creator_id === profile!.id);
  const agreed = sum(crew, (x) => x.payout);
  return (
    <>
      <Link to="/dashboard/campaigns" className="mb-4 inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" aria-hidden />All campaigns</Link>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-2xl"><div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold">{c.title}</h1><Tag tone={c.status === "active" ? "good" : "neutral"}>{CAMPAIGN_STATUS[c.status]}</Tag></div>{brand && <p className="mt-2 text-muted-foreground">By <Link className="rounded font-medium text-foreground hover:underline" to={`/dashboard/people/${brand.user_id}`}>{brand.name}</Link></p>}</div>
        {own ? (
          <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setEditing(true)}><Pencil />Edit</Button><Button variant="outline" disabled={busy} onClick={() => run(() => store().update("campaigns", { id: c.id }, { status: c.status === "active" ? "completed" : "active" }), c.status === "active" ? "No longer taking applications" : "Open again")}>{c.status === "active" ? "Finish campaign" : "Open again"}</Button></div>
        ) : brand && <Button variant="outline" onClick={() => open(brand.user_id)}><MessageCircle />Message the brand</Button>}
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-5">
          {own && pending.length > 0 && (
            <Panel title={`${pending.length} ${pending.length === 1 ? "application" : "applications"} to decide`}>
              <ul className="-my-4 divide-y">
                {pending.map((a) => {
                  const p = who(a.creator_id);
                  return (
                    <li key={a.id} className="py-4">
                      <div className="flex items-start gap-3"><Face person={p} /><div className="min-w-0 flex-1"><p className="font-medium">{p ? <Link className="rounded hover:underline" to={`/dashboard/people/${p.user_id}`}>{p.name}</Link> : "Member"}</p><p className="text-sm text-muted-foreground">{p?.headline}</p></div><div className="text-right"><p className="font-semibold">{inr(a.rate)}</p><p className="text-sm text-muted-foreground">{ago(a.created_at)}</p></div></div>
                      <p className="mt-3 whitespace-pre-line [overflow-wrap:anywhere]">{a.pitch}</p>
                      <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => run(() => store().call("decide_application", { application: a.id, accept: true }), "Accepted. A contract was sent.")}>Accept and send contract</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => store().call("decide_application", { application: a.id, accept: false }), "Declined")}>Decline</Button>{p && <Button size="sm" variant="ghost" onClick={() => open(p.user_id)}>Message</Button>}</div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
          {visible.length > 0 && (
            <Panel title={own ? "Who is on it" : "Your progress"}>
              <ul className="-my-4 divide-y">
                {visible.map((x) => {
                  const p = who(x.creator_id);
                  const at = Object.keys(STAGES).indexOf(x.stage);
                  return (
                    <li key={x.id} className="py-4">
                      <div className="flex items-center gap-3"><Face person={p} size={36} /><p className="flex-1 font-medium">{p?.name || "Member"}</p><span className="font-semibold">{inr(x.payout)}</span></div>
                      <div role="group" aria-label={`Stage for ${p?.name || "member"}`} className="mt-3 grid grid-cols-4 gap-1.5">
                        {(Object.keys(STAGES) as Stage[]).map((s, i) => <button key={s} aria-pressed={s === x.stage} disabled={busy} onClick={() => s !== x.stage && run(() => store().update("campaign_creators", { id: x.id }, { stage: s }), `Moved to ${STAGES[s].toLowerCase()}`)} className={`rounded border-t-4 pt-1.5 text-left text-sm ${i <= at ? "border-primary" : "border-muted"} ${i === at ? "font-semibold" : "text-muted-foreground hover:text-foreground"}`}>{STAGES[s]}</button>)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
          <Panel title="About this campaign"><p className="whitespace-pre-line [overflow-wrap:anywhere]">{c.description || "No description."}</p></Panel>
          {c.guidelines && <Panel title="Brief and rules"><div className="prose-yukt"><ReactMarkdown disallowedElements={["img"]}>{c.guidelines.replace(/([^\n])\n(?!\n)/g, "$1  \n")}</ReactMarkdown></div></Panel>}
        </div>
        <div className="space-y-5">
          <Panel>
            <dl className="space-y-3">
              {[["Total budget", inr(c.total_budget)], ...(own && agreed ? [["Agreed so far", inr(agreed)]] : []), ["Format", c.content_format], ["Topic", c.niche], ["Finish by", c.deadline && longDate(c.deadline)]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
            </dl>
          </Panel>
          {!own && profile!.role !== "brand" && (mine ? (
            <Panel title="Your application">
              <Tag tone={mine.status === "accepted" ? "good" : mine.status === "declined" ? "neutral" : "wait"}>{{ pending: "Waiting for the brand", accepted: "You are in", declined: "Not this time" }[mine.status]}</Tag>
              <p className="mt-3 whitespace-pre-line [overflow-wrap:anywhere]">{mine.pitch}</p><p className="mt-3 font-semibold">{inr(mine.rate)}</p>
              {mine.status === "pending" && <Button size="sm" variant="outline" className="mt-4" disabled={busy} onClick={() => run(() => store().remove("campaign_applications", mine.id), "Application withdrawn")}>Withdraw</Button>}
              {mine.status === "accepted" && <Button asChild size="sm" className="mt-4"><Link to="/dashboard/contracts">Open the contract</Link></Button>}
            </Panel>
          ) : visible.length ? null : c.status === "active" && <Apply campaign={c} />)}
        </div>
      </div>
      {editing && <CampaignForm campaign={c} brandId={c.brand_id} onClose={() => setEditing(false)} />}
    </>
  );
}
