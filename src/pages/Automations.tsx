import { Check } from "lucide-react";
import { Loading, PageHeader, Panel } from "@/components/app/bits";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { AUTOMATIONS, useOff } from "@/lib/automations";
import { store, useAction } from "@/lib/store";

const ALWAYS = [
  ["A brand marks a step as paid", "The amount is added to the creator's income"],
  ["You accept an application", "The contract is written from the campaign, with a script step and a final step"],
  ["Every step of a contract is paid", "The contract closes itself"],
  ["Each hour", "Connected Instagram, Facebook and YouTube accounts update"],
];

export default function Automations() {
  const { userId } = useAuth();
  const { off, ready } = useOff();
  const { run, busy } = useAction();
  if (!ready) return <Loading />;
  const set = (id: string, on: boolean) =>
    run(() => store().upsert("automation_settings", { user_id: userId!, switched_off: on ? off.filter((x) => x !== id) : [...off, id] }, "user_id"));
  return (
    <>
      <PageHeader title="Automations" note="The small jobs Yukt does so you do not have to remember them." />
      <div className="space-y-5">
        <Panel title="Yours to switch">
          <ul className="-my-1 divide-y">
            {AUTOMATIONS.map((a) => (
              <li key={a.id}>
                <label className="flex cursor-pointer items-center gap-5 py-4">
                  <span className="grid flex-1 gap-x-8 gap-y-1 md:grid-cols-[1fr_1.4fr]"><span className="font-medium">{a.when}</span><span className="text-muted-foreground">{a.then}</span></span>
                  <Switch checked={!off.includes(a.id)} disabled={busy} onCheckedChange={(on) => set(a.id, on)} aria-label={`${a.when}: ${a.then}`} />
                </label>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Always on">
          <ul className="-my-1 divide-y">
            {ALWAYS.map(([when, then]) => <li key={when} className="flex items-center gap-5 py-4"><span className="grid flex-1 gap-x-8 gap-y-1 md:grid-cols-[1fr_1.4fr]"><span className="font-medium">{when}</span><span className="text-muted-foreground">{then}</span></span><Check className="mx-3 h-5 w-5 text-success" aria-label="On" /></li>)}
          </ul>
        </Panel>
      </div>
    </>
  );
}
