import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Field, Logo, Submit, useTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ROLES } from "@/lib/platforms";
import type { Role } from "@/lib/types";

type Mode = "signin" | "signup" | "forgot" | "sent" | "reset";
const TITLES: Record<Mode, string> = { signin: "Sign in", signup: "Create your account", forgot: "Reset your password", sent: "Check your email", reset: "Choose a new password" };

export default function Auth() {
  const { userId, demo, signOut, recovering, doneRecovering } = useAuth();
  const [params] = useSearchParams();
  const go = useNavigate();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "signin");
  const [role, setRole] = useState<Role>("creator");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const now = recovering ? "reset" : mode;
  useTitle(TITLES[now]);
  // Coming here from the demo means the person wants a real account.
  useEffect(() => { if (demo) void signOut(); }, [demo, signOut]);
  if (userId && !demo && !recovering) return <Navigate to="/dashboard" replace />;

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const swap = (m: Mode) => { setMode(m); setError(""); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const email = f.email.trim();
    try {
      if (now === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: f.password });
        if (error) throw error;
      } else if (now === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password: f.password, options: { data: { name: f.name.trim(), role }, emailRedirectTo: `${location.origin}/dashboard` } });
        if (error) throw error;
        if (!data.session) swap("sent");
      } else if (now === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth` });
        if (error) throw error;
        swap("sent");
      } else {
        const { error } = await supabase.auth.updateUser({ password: f.password });
        if (error) throw error;
        doneRecovering();
        toast.success("Password changed");
        go("/dashboard");
      }
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      setError(/invalid login/i.test(m) ? "That email and password do not match." : /not confirmed/i.test(m) ? "Confirm your email first. The link is in your inbox." : /fetch/i.test(m) ? "Could not reach the server. Check your connection." : m || "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="container flex min-h-dvh flex-col py-6">
      <Logo />
      <main className="mx-auto my-auto w-full max-w-md py-10">
        <h1 className="text-3xl font-bold">{TITLES[now]}</h1>
        {now === "sent" ? (
          <div className="mt-4 space-y-5"><p className="text-muted-foreground">We sent a link to <b className="text-foreground">{f.email}</b>. Open it on this device to continue. It can take a few minutes and may land in spam.</p><Button variant="outline" onClick={() => swap("signin")}>Back to sign in</Button></div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {now === "signup" && (
              <>
                <fieldset>
                  <legend className="field-label">I am a</legend>
                  <div className="grid gap-2">
                    {(Object.keys(ROLES) as Role[]).map((r) => (
                      <label key={r} className="flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                        <input type="radio" name="role" className="mt-1 accent-primary" checked={role === r} onChange={() => setRole(r)} /><span><span className="block font-medium">{ROLES[r].name}</span><span className="text-sm text-muted-foreground">{ROLES[r].blurb}</span></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field label={role === "brand" ? "Brand name" : "Your name"}>{(id) => <Input id={id} required maxLength={80} autoComplete={role === "brand" ? "organization" : "name"} value={f.name} onChange={set("name")} />}</Field>
              </>
            )}
            {now !== "reset" && <Field label="Email">{(id) => <Input id={id} type="email" required autoComplete="email" value={f.email} onChange={set("email")} />}</Field>}
            {now !== "forgot" && <Field label={now === "reset" ? "New password" : "Password"} hint={now === "signin" ? undefined : "At least 8 characters."}>{(id) => <Input id={id} type="password" required minLength={now === "signin" ? undefined : 8} autoComplete={now === "signin" ? "current-password" : "new-password"} value={f.password} onChange={set("password")} />}</Field>}
            {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <Submit busy={busy} className="h-11 w-full">{{ signin: "Sign in", signup: "Create account", forgot: "Email me a link", reset: "Save password" }[now]}</Submit>
            {now === "signup" && <p className="text-sm text-muted-foreground">By creating an account you agree to how Yukt handles your data, described on the <Link className="underline" to="/privacy">privacy page</Link>.</p>}
          </form>
        )}
        {now === "signin" && <div className="mt-6 flex flex-wrap justify-between gap-3 text-sm"><button className="rounded text-primary hover:underline" onClick={() => swap("signup")}>Create an account</button><button className="rounded text-muted-foreground hover:underline" onClick={() => swap("forgot")}>Forgot your password?</button></div>}
        {(now === "signup" || now === "forgot") && <button className="mt-6 rounded text-sm text-primary hover:underline" onClick={() => swap("signin")}>Back to sign in</button>}
      </main>
    </div>
  );
}
