import { MapPin, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { compact, inr } from "@/lib/format";
import { ROLES, TEAM_ROLES } from "@/lib/platforms";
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

export function PersonCard({ person, accounts }: { person: Profile; accounts: SocialAccount[] }) {
  const total = sum(accounts.filter((a) => a.platform !== "whatsapp"), (a) => a.followers);
  const { open, busy } = useMessage();
  return (
    <article className="panel relative flex flex-col p-5 transition-colors focus-within:border-input hover:border-input">
      <div className="flex items-start gap-3">
        <Face person={person} size={48} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold"><Link className="after:absolute after:inset-0" to={`/dashboard/people/${person.user_id}`}>{person.name}</Link></h3>
          <p className="text-sm text-muted-foreground">{ROLES[person.role].name}</p>
        </div>
        {person.available && <Tag tone="good">{person.role === "brand" ? "Hiring" : "Open to work"}</Tag>}
      </div>
      <p className="mt-3 line-clamp-2 min-h-[2.8em]">{person.headline}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{person.niches.slice(0, 3).map((n) => <Tag key={n}>{n}</Tag>)}</div>
      <div className="mt-4 flex items-center gap-1.5">
        {accounts.slice(0, 4).map((a) => <PlatformIcon key={a.id} id={a.platform} size={24} />)}
        {total > 0 && <span className="ml-1 text-sm"><b className="font-semibold">{compact(total)}</b> <span className="text-muted-foreground">followers</span></span>}
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 border-t pt-4 text-sm">
        <span className="min-w-0 truncate">
          {person.rate_from ? <>From <b className="font-semibold">{inr(person.rate_from)}</b></> : person.location ? <span className="inline-flex items-center gap-1 text-muted-foreground"><MapPin className="h-3.5 w-3.5" aria-hidden />{person.location}</span> : null}
        </span>
        <Button size="sm" variant="outline" className="relative" disabled={busy} onClick={() => open(person.user_id)}><MessageCircle />Message</Button>
      </div>
    </article>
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
