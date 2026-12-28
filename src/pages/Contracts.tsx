import { Check, ExternalLink, FileSignature, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Empty, Face, Field, Loading, Modal, PageHeader, Problem, Segmented, Submit, Tag } from "@/components/app/bits";
import { useMessage } from "@/components/app/people";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { cleanUrl, due, inr, longDate, shortDate } from "@/lib/format";
import { sum } from "@/lib/stats";
import { store, useAction, useList } from "@/lib/store";
import type { Contract, Milestone, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS = { draft: ["Offer", "wait"], active: ["Active", "good"], completed: ["Finished", "neutral"], cancelled: ["Declined", "neutral"] } as const;
const STEP = { pending: ["To do", "neutral"], in_review: ["Waiting for review", "wait"], approved: ["Approved, to be paid", "brand"], paid: ["Paid", "good"] } as const;
const move = (milestone: string, action: string, extra: Record<string, string> = {}) => store().call("update_milestone", { milestone, action, link: null, comment: null, ...extra });

function Step({ m, contract, brand, canSubmit }: { m: Milestone; contract: Contract; brand: boolean; canSubmit: boolean }) {
  const { run, busy } = useAction();
  const [form, setForm] = useState<"submit" | "changes" | null>(null);
  const [text, setText] = useState("");
  const active = contract.status === "active";
  const link = cleanUrl(m.submission_url || "");
  const [label, tone] = STEP[m.status];
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = cleanUrl(text);
    if (form === "submit" && !url) return void toast.error("Paste a full link, such as one from Google Drive or YouTube.");
    if (await run(() => (form === "submit" ? move(m.id, "submit", { link: url! }) : move(m.id, "request_changes", { comment: text.trim() })), form === "submit" ? "Sent for review" : "Changes requested")) { setForm(null); setText(""); }
  };
  return (
    <li className="relative pb-6 pl-9 last:pb-0">
      <span aria-hidden className={cn("absolute left-0 top-0.5 grid h-6 w-6 place-items-center rounded-full border-2", m.status === "paid" ? "border-success bg-success text-card" : m.status === "pending" ? "border-input bg-card" : "border-primary bg-primary/10")}>{m.status === "paid" && <Check className="h-3.5 w-3.5" />}</span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><p className="font-medium">{m.title}</p><Tag tone={tone}>{label}</Tag><span className="ml-auto font-semibold tabular-nums">{inr(m.amount)}</span></div>
      <p className="text-sm text-muted-foreground">{m.percentage}% of the total{m.paid_at ? `, paid on ${shortDate(m.paid_at)}` : ""}</p>
      {m.feedback && <p className="mt-2 rounded-md bg-marigold/15 px-3 py-2 text-sm"><b className="font-semibold">Changes asked for:</b> {m.feedback}</p>}
      {(active || link) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {link && <Button asChild size="sm" variant="outline"><a href={link} target="_blank" rel="noreferrer nofollow"><ExternalLink />Open the work</a></Button>}
          {active && !brand && canSubmit && m.status === "pending" && <Button size="sm" onClick={() => setForm("submit")}>Send work for review</Button>}
          {active && brand && m.status === "in_review" && <><Button size="sm" disabled={busy} onClick={() => run(() => move(m.id, "approve"), "Approved")}>Approve</Button><Button size="sm" variant="outline" onClick={() => setForm("changes")}>Ask for changes</Button></>}
          {active && brand && m.status === "approved" && <Button size="sm" disabled={busy} onClick={() => run(() => move(m.id, "mark_paid"), "Marked as paid")}>I have paid {inr(m.amount)}</Button>}
        </div>
      )}
      {active && brand && m.status === "approved" && <p className="mt-2 text-sm text-muted-foreground">Pay by UPI or bank transfer first. Yukt keeps the record but does not move money.</p>}
      <Modal open={!!form} onClose={() => setForm(null)} title={form === "submit" ? `Send "${m.title}"` : "Ask for changes"} note={form === "submit" ? "Share a link the brand can open." : "Say what to change. The step goes back to the creator."}>
        <form onSubmit={send} className="space-y-4">
          {form === "submit" ? <Field label="Link to the work">{(id) => <Input id={id} required value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} placeholder="https://" />}</Field> : <Field label="What should change?">{(id) => <Textarea id={id} required rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />}</Field>}
          <Submit busy={busy} className="w-full">{form === "submit" ? "Send for review" : "Send"}</Submit>
        </form>
      </Modal>
    </li>
  );
}

function Card({ c, steps, other }: { c: Contract; steps: Milestone[]; other?: Profile }) {
  const { userId } = useAuth();
  const { ownerId, isMine, role } = useWorkspace();
  const { run, busy } = useAction();
  const { open } = useMessage();
  const brand = c.brand_id === ownerId;
  const [label, tone] = STATUS[c.status];
  const paid = sum(steps.filter((m) => m.status === "paid"), (m) => m.amount);
  return (
    <article className="panel p-5 sm:p-6">
      <header className="flex flex-wrap items-start gap-4">
        <Face person={other} size={44} />
        <div className="min-w-0 flex-1 basis-52"><h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold">{c.title}<Tag tone={tone}>{label}</Tag></h2><p className="mt-0.5 text-muted-foreground">With {other ? <Link className="rounded text-foreground hover:underline" to={`/dashboard/people/${other.user_id}`}>{other.name}</Link> : "a member"}{c.deadline && c.status !== "completed" && <span title={longDate(c.deadline)}>, due {due(c.deadline)}</span>}</p></div>
        <div className="sm:text-right"><p className="font-heading text-2xl font-semibold">{inr(c.total_amount)}</p><p className="text-sm text-muted-foreground">{inr(paid)} paid</p></div>
      </header>
      {c.guidelines && <details className="mt-4 rounded-lg bg-muted px-4 py-3"><summary className="cursor-pointer font-medium">Terms</summary><p className="mt-2 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{c.guidelines}</p></details>}
      <ol className="mt-5">{steps.map((m) => <Step key={m.id} m={m} contract={c} brand={brand && c.brand_id === userId} canSubmit={!brand && (isMine || role === "manager")} />)}</ol>
      <footer className="mt-5 flex flex-wrap gap-2 border-t pt-4">
        {c.status === "draft" && isMine && (brand ? <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => store().call("respond_contract", { contract: c.id, accept: false }), "Offer withdrawn")}>Withdraw the offer</Button> : <><Button size="sm" disabled={busy} onClick={() => run(() => store().call("respond_contract", { contract: c.id, accept: true }), "Accepted. Work can start.")}>Accept the offer</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => store().call("respond_contract", { contract: c.id, accept: false }), "Declined")}>Decline</Button></>)}
        {other && <Button size="sm" variant="ghost" onClick={() => open(other.user_id)}><MessageCircle />Message</Button>}
      </footer>
    </article>
  );
}

export default function Contracts() {
  const { ownerId, owner, canSeeMoney } = useWorkspace();
  const [tab, setTab] = useState<"open" | "done">("open");
  const { rows, loading, error } = useList("contracts", { any: [["brand_id", ownerId], ["creator_id", ownerId]], order: ["created_at", "desc"] }, canSeeMoney);
  const { rows: steps } = useList("milestones", { in: ["contract_id", rows.map((c) => c.id)], order: ["created_at", "asc"] });
  const other = (c: Contract) => (c.brand_id === ownerId ? c.creator_id : c.brand_id);
  const { rows: people } = useList("profiles", { in: ["user_id", [...new Set(rows.map(other))]] });
  if (!canSeeMoney) return <><PageHeader title="Contracts" /><div className="panel"><Empty title="You do not have access to this">Your role on {owner.name}'s team does not include contracts.</Empty></div></>;
  if (loading) return <Loading />;
  if (error) return <Problem error={error} />;
  const shown = rows.filter((c) => (c.status === "draft" || c.status === "active") === (tab === "open"));
  return (
    <>
      <PageHeader title="Contracts" note="Who does what, when it is due and what has been paid."><Segmented label="Show" value={tab} onChange={setTab} options={[["open", "Current"], ["done", "Past"]]} /></PageHeader>
      {shown.length ? <div className="space-y-5">{shown.map((c) => <Card key={c.id} c={c} steps={steps.filter((m) => m.contract_id === c.id)} other={people.find((p) => p.user_id === other(c))} />)}</div> : (
        <div className="panel"><Empty icon={FileSignature} title={tab === "open" ? "No current contracts" : "No past contracts"} action={tab === "open" && <Button asChild><Link to={owner.role === "brand" ? "/dashboard/discover" : "/dashboard/campaigns"}>{owner.role === "brand" ? "Find a creator" : "Find work"}</Link></Button>}>{owner.role === "brand" ? "Send an offer from someone's profile, or accept an application to a campaign." : "Offers from brands show up here, ready to accept or decline."}</Empty></div>
      )}
    </>
  );
}
