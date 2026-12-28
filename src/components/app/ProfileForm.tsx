import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cleanUrl } from "@/lib/format";
import { LANGUAGES, NICHES } from "@/lib/platforms";
import { store, useAction } from "@/lib/store";
import type { Profile, Role } from "@/lib/types";
import { Choices, Field, Submit } from "./bits";

/** The public profile. Used once when someone joins and again in Settings. */
export function ProfileForm({ profile, role = profile.role, label, onSaved }: { profile: Profile; role?: Role; label: string; onSaved: () => Promise<void> }) {
  const { run, busy } = useAction();
  const [f, setF] = useState({
    name: profile.name, headline: profile.headline || "", bio: profile.bio || "", location: profile.location || "", website: profile.website || "",
    rate: profile.rate_from ? String(profile.rate_from) : "", niches: profile.niches, languages: profile.languages, available: profile.available,
  });
  const set = (k: "name" | "headline" | "bio" | "location" | "website" | "rate") => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const brand = role === "brand";
  return (
    <form className="space-y-5" onSubmit={async (e) => {
      e.preventDefault();
      const website = cleanUrl(f.website);
      if (f.website.trim() && !website) return void toast.error("That website address does not look right.");
      await run(async () => {
        if (role !== profile.role) await store().call("set_my_role", { new_role: role });
        await store().update("profiles", { user_id: profile.user_id }, {
          name: f.name.trim(), headline: f.headline.trim() || null, bio: f.bio.trim() || null, location: f.location.trim() || null, website,
          rate_from: !brand && f.rate ? Math.round(Number(f.rate)) : null, niches: f.niches, languages: f.languages, available: f.available, onboarded: true,
        });
        await onSaved();
      }, "Profile saved");
    }}>
      <Field label={brand ? "Brand name" : "Name"}>{(id) => <Input id={id} required maxLength={80} value={f.name} onChange={set("name")} />}</Field>
      <Field label="One line about you">{(id) => <Input id={id} maxLength={120} value={f.headline} onChange={set("headline")} placeholder={brand ? "Gentle skin care made in Jaipur" : role === "manager" ? "I grow food channels and run brand deals" : "Honest beauty for Indian skin"} />}</Field>
      <div><p className="field-label">{brand ? "What you sell" : "Topics"} <span className="font-normal text-muted-foreground">(up to 5)</span></p><Choices value={f.niches} onChange={(niches) => setF({ ...f, niches })} options={NICHES} max={5} /></div>
      <div><p className="field-label">Languages</p><Choices value={f.languages} onChange={(languages) => setF({ ...f, languages })} options={LANGUAGES} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City">{(id) => <Input id={id} maxLength={80} value={f.location} onChange={set("location")} />}</Field>
        <Field label="Website">{(id) => <Input id={id} maxLength={200} value={f.website} onChange={set("website")} placeholder="yourname.com" />}</Field>
      </div>
      {!brand && <Field label="Your work starts from (₹)" hint="Shown on your profile. Leave it empty to discuss it in messages.">{(id) => <Input id={id} type="number" inputMode="numeric" min={0} max={100000000} value={f.rate} onChange={set("rate")} />}</Field>}
      <Field label="About">{(id) => <Textarea id={id} rows={4} maxLength={2000} value={f.bio} onChange={set("bio")} />}</Field>
      <Field label={brand ? "Looking for creators and managers" : "Open to work"} hint="Shows a tag on your profile in Discover.">{(id) => <Switch id={id} checked={f.available} onCheckedChange={(available) => setF({ ...f, available })} />}</Field>
      <Submit busy={busy}>{label}</Submit>
    </form>
  );
}
