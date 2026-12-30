import { useEffect, useState } from "react";
import { Loading, Field, PageHeader, Panel, Submit } from "@/components/app/bits";
import { ProfileForm } from "@/components/app/ProfileForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { store, useAction, useList } from "@/lib/store";
import { useTheme } from "@/lib/theme";

export default function Settings() {
  const { userId, profile, email, reloadProfile } = useAuth();
  const { dark, toggle } = useTheme();
  const { run, busy } = useAction();
  const { rows: [saved], loading } = useList("private_details", { eq: { user_id: userId } });
  const [f, setF] = useState({ upi_id: "", gstin: "", phone: "" });
  useEffect(() => { if (saved) setF({ upi_id: saved.upi_id || "", gstin: saved.gstin || "", phone: saved.phone || "" }); }, [saved]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  if (loading) return <Loading />;
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid items-start gap-x-12 gap-y-9 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Public profile"><ProfileForm profile={profile!} label="Save profile" onSaved={reloadProfile} /></Panel>
        <div className="space-y-9">
          <Panel title="Private details">
            <p className="mb-4 text-muted-foreground">Kept for your own records. Nobody else on Yukt can see these, not even your team.</p>
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(() => store().upsert("private_details", { user_id: userId!, upi_id: f.upi_id.trim() || null, gstin: f.gstin.trim().toUpperCase() || null, phone: f.phone.trim() || null }, "user_id"), "Saved"); }}>
              <Field label="UPI ID">{(id) => <Input id={id} maxLength={100} value={f.upi_id} onChange={set("upi_id")} placeholder="name@bank" />}</Field>
              <Field label="GSTIN">{(id) => <Input id={id} maxLength={15} minLength={15} value={f.gstin} onChange={set("gstin")} />}</Field>
              <Field label="Phone">{(id) => <Input id={id} type="tel" maxLength={20} value={f.phone} onChange={set("phone")} />}</Field>
              <Submit busy={busy} variant="outline">Save details</Submit>
            </form>
          </Panel>
          <Panel title="Appearance"><div className="flex items-center justify-between gap-3"><span>{dark ? "Dark colours" : "Light colours"}</span><Button variant="outline" size="sm" onClick={toggle}>{dark ? "Use light" : "Use dark"}</Button></div></Panel>
          {email && <Panel title="Account"><p className="text-sm text-muted-foreground">Signed in as</p><p className="[overflow-wrap:anywhere]">{email}</p></Panel>}
        </div>
      </div>
    </>
  );
}
