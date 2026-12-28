import { IndianRupee, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Delta, Empty, Field, Loading, Modal, PageHeader, Panel, PlatformIcon, Problem, Stat, Stats, Submit } from "@/components/app/bits";
import { Bars, Trend } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/contexts/AuthContext";
import { forInput, inr, inrShort, longDate, shortDate } from "@/lib/format";
import { platformIds, PLATFORMS, REVENUE } from "@/lib/platforms";
import { byMonth, change, groupTotals, sum } from "@/lib/stats";
import { store, useAction, useList } from "@/lib/store";
import type { PlatformId, RevenueEntry, RevenueKind } from "@/lib/types";

function AddIncome({ ownerId, onClose }: { ownerId: string; onClose: () => void }) {
  const { run, busy } = useAction();
  const [f, setF] = useState({ amount: "", kind: "brand_deal", platform: "", received_on: forInput(new Date().toISOString()), note: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal open onClose={onClose} title="Add income" note="Payments on Yukt contracts are added for you when the brand marks them as paid.">
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => store().insert("revenue_entries", { user_id: ownerId, amount: Number(f.amount), kind: f.kind as RevenueKind, platform: (f.platform || null) as PlatformId | null, received_on: f.received_on, note: f.note.trim() || null }), "Income added")) onClose();
      }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (₹)">{(id) => <Input id={id} type="number" inputMode="decimal" step="0.01" min={1} max={1000000000} required value={f.amount} onChange={set("amount")} />}</Field>
          <Field label="Received on">{(id) => <Input id={id} type="date" required max={forInput(new Date().toISOString())} value={f.received_on} onChange={set("received_on")} />}</Field>
          <Field label="Source">{(id) => <select id={id} className="native-select" value={f.kind} onChange={set("kind")}>{Object.entries(REVENUE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
          <Field label="Platform">{(id) => <select id={id} className="native-select" value={f.platform} onChange={set("platform")}><option value="">Not tied to one</option>{platformIds.map((p) => <option key={p} value={p}>{PLATFORMS[p].name}</option>)}</select>}</Field>
        </div>
        <Field label="Note">{(id) => <Input id={id} maxLength={500} value={f.note} onChange={set("note")} />}</Field>
        <Submit busy={busy} className="w-full">Add income</Submit>
      </form>
    </Modal>
  );
}

function Row({ r }: { r: RevenueEntry }) {
  const { run, busy } = useAction();
  return (
    <li className="flex items-center gap-3 py-3">
      {r.platform ? <PlatformIcon id={r.platform} size={32} /> : <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><IndianRupee className="h-4 w-4" aria-hidden /></span>}
      <div className="min-w-0 flex-1"><p className="truncate font-medium">{r.note || REVENUE[r.kind]}</p><p className="text-sm text-muted-foreground"><span title={longDate(r.received_on)}>{REVENUE[r.kind]}, {shortDate(r.received_on)}</span></p></div>
      <span className="font-semibold tabular-nums">{inr(r.amount)}</span>
      {r.source === "manual" ? <Button variant="ghost" size="icon" disabled={busy} aria-label={`Delete ${r.note || REVENUE[r.kind]}`} onClick={() => run(() => store().remove("revenue_entries", r.id), "Deleted")}><Trash2 className="text-muted-foreground" /></Button> : <span className="hidden w-10 sm:block" />}
    </li>
  );
}

export default function Revenue() {
  const { ownerId, owner, canSeeMoney } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const { rows, loading, error } = useList("revenue_entries", { eq: { user_id: ownerId }, order: ["received_on", "desc"], limit: 1000 }, canSeeMoney);
  const { rows: contracts } = useList("contracts", { eq: { creator_id: ownerId, status: "active" } }, canSeeMoney);
  const { rows: milestones } = useList("milestones", { in: ["contract_id", contracts.map((c) => c.id)] });
  const months = useMemo(() => byMonth(rows, 12), [rows]);
  if (!canSeeMoney) return <><PageHeader title="Revenue" /><Panel><Empty title="You do not have access to this">Your role on {owner.name}'s team does not include money.</Empty></Panel></>;
  if (loading) return <Loading />;
  if (error) return <Problem error={error} />;
  const owed = milestones.filter((m) => m.status !== "paid");
  const [last, current] = months.slice(-2);
  const year = sum(months, (m) => m.value);
  const from = months[0].key;
  const recent = rows.filter((r) => r.received_on.slice(0, 7) >= from);
  return (
    <>
      <PageHeader title="Revenue" note="What you earned, from every platform and every deal."><Button onClick={() => setAdding(true)}><Plus />Add income</Button></PageHeader>
      {!rows.length && !owed.length ? (
        <Panel><Empty icon={IndianRupee} title="No income recorded yet" action={<Button onClick={() => setAdding(true)}>Add income</Button>}>Add past payments, connect YouTube for ad revenue, or get paid through a Yukt contract.</Empty></Panel>
      ) : (
        <div className="space-y-5">
          <Stats>
            <Stat label="This month so far" value={current.value} format={inr}><span className="text-sm text-muted-foreground">Updated as payments arrive</span></Stat>
            <Stat label="Last month" value={last.value} format={inr}><Delta value={change(last.value, months[months.length - 3].value)} /></Stat>
            <Stat label="Last 12 months" value={year} format={inrShort}><span className="text-sm text-muted-foreground">{inrShort(year / Math.max(1, months.filter((m) => m.value > 0).length))} in an average earning month</span></Stat>
            <Stat label="Still to come from contracts" value={sum(owed, (m) => m.amount)} format={inrShort}><span className="text-sm text-muted-foreground">{owed.length} {owed.length === 1 ? "payment" : "payments"} not made yet</span></Stat>
          </Stats>
          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <Panel title="Income by month"><Trend type="bar" data={months.map((m) => ({ label: m.label, detail: `${m.label} ${m.key.slice(0, 4)}`, value: m.value }))} name="income" format={inrShort} height={260} /></Panel>
            <Panel title="Where it comes from"><Bars format={inrShort} rows={groupTotals(recent, (r) => r.kind, (r) => Number(r.amount)).map((g) => ({ ...g, label: REVENUE[g.key as RevenueKind] }))} /></Panel>
          </div>
          <Panel title="Payments"><ul className="-my-3 divide-y">{rows.slice(0, 50).map((r) => <Row key={r.id} r={r} />)}</ul></Panel>
        </div>
      )}
      {adding && <AddIncome ownerId={ownerId} onClose={() => setAdding(false)} />}
    </>
  );
}
