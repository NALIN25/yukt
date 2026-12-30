import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { compact, inr } from "@/lib/format";
import { TEAM_ROLES } from "@/lib/platforms";
import { store, useAction } from "@/lib/store";
import { sum } from "@/lib/stats";
import type { Profile, SocialAccount, TeamRole } from "@/lib/types";
import { Face, Field, Modal, PlatformIcon, Submit, Tag } from "./bits";

export function useMessage() {
  const go = useNavigate();
  const { run, busy } = useAction();
  const open = (userId: string, draft?: string) =>
    run(async () => go(`/dashboard/messages/${await store().call<string>("start_conversation", { other: userId })}`, { state: { draft } }));
  return { open, busy };
}

export function PersonRow({ person, accounts }: { person: Profile; accounts: SocialAccount[] }) {
  const total = sum(accounts.filter((a) => a.platform !== "whatsapp"), (a) => a.followers);
  const { open, busy } = useMessage();
  return (
    <li className="relative grid items-center gap-x-6 gap-y-2 py-4 hover:bg-muted/50 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_10rem_8rem_auto]">
      <div className="flex min-w-0 items-start gap-3">
        <Face person={person} />
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-baseline gap-x-2 font-body text-[15px] font-semibold"><Link className="after:absolute after:inset-0" to={`/dashboard/people/${person.user_id}`}>{person.name}</Link>{person.available && <Tag tone="good">{person.role === "brand" ? "Hiring" : "Open to work"}</Tag>}</h3>
          <p className="line-clamp-2">{person.headline}</p>
          <p className="text-sm text-muted-foreground">{[...person.niches.slice(0, 3), person.location].filter(Boolean).join(", ")}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 max-lg:pl-[3.25rem] sm:max-lg:col-start-1 lg:block">
        {total > 0 && <p className="whitespace-nowrap tabular-nums"><b className="font-semibold">{compact(total)}</b> <span className="text-sm text-muted-foreground">followers</span></p>}
        <p className="flex gap-1 lg:mt-1">{accounts.slice(0, 4).map((a) => <PlatformIcon key={a.id} id={a.platform} size={18} className="rounded" />)}</p>
      </div>
      <p className="whitespace-nowrap tabular-nums max-lg:pl-[3.25rem] sm:max-lg:col-start-1">{person.rate_from ? <><span className="text-sm text-muted-foreground">From</span> {inr(person.rate_from)}</> : <span className="text-sm text-muted-foreground">{person.role === "brand" ? "" : "Ask for rate"}</span>}</p>
      <Button size="sm" variant="outline" className="relative justify-self-start max-sm:ml-[3.25rem] sm:max-lg:col-start-2 sm:max-lg:row-start-1" disabled={busy} onClick={() => open(person.user_id)}>Message</Button>
    </li>
  );
}

/** A brand sends a creator a contract. The creator decides; nothing is owed until they accept. */
export function OfferDialog({ person, open, onClose }: { person: Profile; open: boolean; onClose: () => void }) {
  const { run, busy } = useAction();
  const go = useNavigate();
  const [f, setF] = useState({ title: "", amount: "", due: "", terms: "", upfront: "30" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const amount = Number(f.amount);
  const first = Math.round((amount * Number(f.upfront)) / 100);
  return (
    <Modal open={open} onClose={onClose} title={`Send ${person.name} an offer`} note="They can accept or decline. Work starts when they accept.">
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const ok = await run(() => store().call("create_contract", { creator: person.user_id, title: f.title.trim(), amount, terms: f.terms.trim() || null, due: f.due ? new Date(`${f.due}T23:59`).toISOString() : null, upfront: Number(f.upfront) }), "Offer sent");
        if (ok) go("/dashboard/contracts");
      }}>
        <Field label="What is the work?">{(id) => <Input id={id} required maxLength={120} value={f.title} onChange={set("title")} placeholder="Two reels for the winter launch" />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Total (₹)">{(id) => <Input id={id} type="number" inputMode="numeric" min={1} max={100000000} required value={f.amount} onChange={set("amount")} />}</Field>
          <Field label="Due">{(id) => <Input id={id} type="date" value={f.due} onChange={set("due")} />}</Field>
        </div>
        <Field label="Paid when the script is approved" hint={amount > 0 ? `${inr(first)} after the script, ${inr(amount - first)} once the content is live.` : undefined}>
          {(id) => <select id={id} className="native-select" value={f.upfront} onChange={set("upfront")}>{[0, 20, 30, 50].map((v) => <option key={v} value={v}>{v ? `${v}% of the total` : "Nothing, pay once it is live"}</option>)}</select>}
        </Field>
        <Field label="Terms">{(id) => <Textarea id={id} rows={4} maxLength={4000} value={f.terms} onChange={set("terms")} placeholder="Deliverables, usage rights, what to avoid" />}</Field>
        <Submit busy={busy} className="w-full">Send offer</Submit>
      </form>
    </Modal>
  );
}

/** Works both ways: ask someone to run your accounts, or offer to run theirs. */
export function TeamDialog({ person, mode, open, onClose }: { person: Profile; mode: "hire" | "offer"; open: boolean; onClose: () => void }) {
  const { userId } = useAuth();
  const { run, busy } = useAction();
  const [role, setRole] = useState<TeamRole>("manager");
  const [note, setNote] = useState("");
  return (
    <Modal
      open={open} onClose={onClose} title={mode === "hire" ? `Invite ${person.name} to your team` : `Offer to manage ${person.name}`}
      note={mode === "hire" ? "They get access to your accounts on Yukt once they accept. You can remove them at any time." : "You get access to their accounts on Yukt if they accept."}
    >
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const row = { owner_id: mode === "hire" ? userId! : person.user_id, member_id: mode === "hire" ? person.user_id : userId!, role, initiated_by: userId!, note: note.trim() || null };
        if (await run(() => store().insert("team_members", row), mode === "hire" ? "Invitation sent" : "Offer sent")) onClose();
      }}>
        <fieldset className="space-y-2">
          <legend className="field-label">Access</legend>
          {(Object.keys(TEAM_ROLES) as TeamRole[]).map((r) => (
            <label key={r} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <input type="radio" name="role" className="mt-1 accent-primary" checked={role === r} onChange={() => setRole(r)} />
              <span><span className="block font-medium">{TEAM_ROLES[r].name}</span><span className="text-sm text-muted-foreground">{TEAM_ROLES[r].blurb}</span></span>
            </label>
          ))}
        </fieldset>
        <Field label="Note (optional)">{(id) => <Textarea id={id} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        <Submit busy={busy} className="w-full">{mode === "hire" ? "Send invitation" : "Send offer"}</Submit>
      </form>
    </Modal>
  );
}
