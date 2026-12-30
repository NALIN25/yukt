import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { api, useServerStatus } from "@/lib/ai";
import { LOGOS } from "@/lib/logos";
import { useAction, useList } from "@/lib/store";
import { PlatformIcon } from "./bits";

/** One login for Instagram and Facebook. Hidden once both arrive by themselves. */
export function ConnectMeta() {
  const { demo } = useAuth();
  const { ownerId, isMine } = useWorkspace();
  const status = useServerStatus();
  const { run, busy } = useAction();
  const { rows, loading } = useList("social_accounts", { eq: { user_id: ownerId, source: "api" } });
  const has = (p: string) => rows.some((a) => a.platform === p);
  if (!isMine || demo || loading || !status || (has("instagram") && has("facebook"))) return null;
  const ready = status.connect.includes("meta");
  const [w, h, path] = LOGOS.meta;
  return (
    <section className="panel flex flex-wrap items-center gap-x-8 gap-y-5 p-5 md:p-6">
      <div className="min-w-0 flex-1 basis-72">
        <p className="flex gap-1.5" aria-hidden><PlatformIcon id="instagram" size={32} /><PlatformIcon id="facebook" size={32} /></p>
        <h2 className="mt-3 text-base font-semibold">Log in with Meta once, and your numbers fill themselves in</h2>
        <p className="mt-1 max-w-xl text-muted-foreground">Followers, reels, posts, views, likes and comments from your Instagram and Facebook Page arrive in about a minute and keep updating every hour. Yukt can read them. It cannot post or send messages for you.</p>
        {!ready && <p className="mt-2 text-sm">This site's Meta login is still being set up. Until it is ready, you can type your numbers in below.</p>}
      </div>
      <Button size="lg" disabled={!ready || busy} onClick={() => run(async () => { location.href = (await (await api("/api/connect/meta")).json()).url; })}>
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : <svg viewBox={`0 0 ${w} ${h}`} fill="currentColor" aria-hidden><path d={path} /></svg>}Connect with Meta
      </Button>
    </section>
  );
}
