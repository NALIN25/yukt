import { useState } from "react";
import { Logo, Segmented, useTitle } from "@/components/app/bits";
import { ProfileForm } from "@/components/app/ProfileForm";
import { useAuth } from "@/contexts/AuthContext";
import { ROLES } from "@/lib/platforms";
import type { Role } from "@/lib/types";

export default function Onboarding() {
  const { profile, reloadProfile } = useAuth();
  const [role, setRole] = useState<Role>(profile!.role);
  useTitle("Set up your profile");
  return (
    <div className="container py-6">
      <Logo />
      <main className="mx-auto max-w-xl py-10">
        <h1 className="text-3xl font-bold">Set up your profile</h1>
        <p className="mt-2 text-muted-foreground">This is what other people on Yukt see when they find you. You can change it later, except for the kind of account.</p>
        <div className="my-6"><Segmented label="Kind of account" value={role} onChange={setRole} options={(Object.keys(ROLES) as Role[]).map((r) => [r, r === "manager" ? "Manager" : ROLES[r].name])} /><p className="mt-2 text-sm text-muted-foreground">{ROLES[role].blurb}</p></div>
        <ProfileForm profile={profile!} role={role} label="Finish" onSaved={reloadProfile} />
      </main>
    </div>
  );
}
