import { useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarDays, Home, LogOut, Menu, MessageCircle, Moon, Search, Sparkles, Sun } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ago } from "@/lib/format";
import { ROLES } from "@/lib/platforms";
import { store, useAction, useList } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { ErrorBoundary, Face, Loading, Logo, Mark } from "./bits";
import { NAV } from "./nav";
const CommandBar = lazy(() => import("./CommandBar"));

/** Refresh what changed as soon as the database says so. */
function useLive(userId: string | null, demo: boolean) {
  const client = useQueryClient();
  useEffect(() => {
    if (!userId || demo) return;
    let channel = supabase.channel(`live-${userId}`);
    for (const table of ["messages", "notifications", "campaigns", "milestones"])
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        void client.invalidateQueries({ queryKey: [table] });
        if (table === "messages") void client.invalidateQueries({ queryKey: ["conversations"] });
        if (table === "milestones") for (const k of ["contracts", "revenue_entries"]) void client.invalidateQueries({ queryKey: [k] });
      });
    channel.subscribe();
    return () => void supabase.removeChannel(channel);
  }, [userId, demo, client]);
}
export function useUnread() {
  const { userId } = useAuth();
  const { rows: threads } = useList("conversations", { any: [["user_a", userId!], ["user_b", userId!]] });
  const { rows } = useList("messages", { in: ["conversation_id", threads.map((t) => t.id)], order: ["created_at", "desc"], limit: 300 });
  return rows.filter((m) => !m.read_at && m.sender_id !== userId);
}
const linkFor = (type: string) =>
  type.startsWith("team") ? "/dashboard/team" : type.startsWith("application") ? "/dashboard/campaigns" : type.startsWith("message") ? "/dashboard/messages" : "/dashboard/contracts";

function Alerts() {
  const { userId } = useAuth();
  const go = useNavigate();
  const { run } = useAction();
  const [open, setOpen] = useState(false);
  const { rows } = useList("notifications", { eq: { recipient_id: userId }, order: ["created_at", "desc"], limit: 30 });
  const unread = rows.filter((n) => !n.read_at);
  const read = (ids: string[]) => run(() => Promise.all(ids.map((id) => store().update("notifications", { id }, { read_at: new Date().toISOString() }))));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread.length} unread`}>
          <Bell />{unread.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="font-semibold">Notifications</h2>
          {unread.length > 0 && <button className="rounded text-sm text-primary hover:underline" onClick={() => read(unread.map((n) => n.id))}>Mark all read</button>}
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {rows.map((n) => (
            <li key={n.id} className="border-b last:border-0">
              <button
                className="flex w-full gap-3 px-4 py-3 text-left hover:bg-accent focus-visible:ring-inset"
                onClick={() => { setOpen(false); if (!n.read_at) void read([n.id]); go(linkFor(n.type)); }}
              >
                <span className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-primary")} />
                <span><span className={cn("block text-sm", !n.read_at && "font-medium")}>{n.message}</span><span className="text-xs text-muted-foreground">{ago(n.created_at)}</span></span>
              </button>
            </li>
          ))}
          {!rows.length && <li className="px-4 py-8 text-center text-muted-foreground">Nothing yet. Offers, approvals and payments show up here.</li>}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Links({ onPick, unread }: { onPick?: () => void; unread: number }) {
  return (
    <nav aria-label="Main" className="flex-1 space-y-2 overflow-y-auto px-3 py-2">
      {NAV.map((group, i) => (
        <ul key={i} className={cn("space-y-0.5", i > 0 && "border-t pt-2")}>
          {group.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to} end={n.to === "/dashboard"} onClick={onPick}
                className={({ isActive }) => cn("flex min-h-10 items-center gap-3 rounded-md px-3 text-[15px] transition-colors focus-visible:ring-inset", isActive ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
              >
                <n.icon className="h-[18px] w-[18px]" aria-hidden />{n.name}
                {n.name === "Messages" && unread > 0 && <span className="ml-auto rounded-full bg-primary px-1.5 text-xs font-semibold leading-5 text-primary-foreground">{unread}<span className="sr-only"> unread</span></span>}
              </NavLink>
            </li>
          ))}
        </ul>
      ))}
    </nav>
  );
}
function Me() {
  const { profile, demo, signOut } = useAuth();
  return (
    <div className="flex items-center gap-3 border-t p-4">
      <Face person={profile} size={36} />
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{profile?.name}</p><p className="truncate text-xs text-muted-foreground">{profile && ROLES[profile.role].name}</p></div>
      <Button variant="ghost" size="icon" aria-label={demo ? "Leave the demo" : "Sign out"} onClick={async () => { await signOut(); location.assign("/"); }}><LogOut /></Button>
    </div>
  );
}

const TABS = [["/dashboard", "Home", Home], ["/dashboard/content", "Content", CalendarDays], ["/dashboard/ai", "AI", Sparkles], ["/dashboard/messages", "Messages", MessageCircle]] as const;

export default function Shell() {
  const { userId, demo, enterDemo } = useAuth();
  const space = useWorkspace();
  const { dark, toggle } = useTheme();
  const { pathname } = useLocation();
  const unread = useUnread().length;
  const [menu, setMenu] = useState(false);
  const [bar, setBar] = useState(false);
  useLive(userId, !!demo);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setBar((b) => !b);
      }
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);
  return (
    <div className="min-h-dvh lg:pl-60">
      <a href="#main" className="sr-only z-50 rounded-md bg-card px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-card lg:flex"><div className="px-5 py-4"><Logo to="/dashboard" /></div><Links unread={unread} /><Me /></aside>
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="flex w-72 flex-col gap-0 p-0" aria-describedby={undefined}>
          <SheetTitle className="px-5 py-4"><Logo to="/dashboard" /></SheetTitle><Links unread={unread} onPick={() => setMenu(false)} /><Me />
        </SheetContent>
      </Sheet>

      {demo && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-foreground px-4 py-2 text-sm text-background">
          <span>Demo with made-up data. You are looking as a {demo}.</span>
          <button className="rounded font-medium underline underline-offset-4" onClick={() => enterDemo(demo === "creator" ? "brand" : "creator")}>See it as a {demo === "creator" ? "brand" : "creator"}</button>
          <Link className="rounded font-medium underline underline-offset-4" to="/auth?mode=signup">Create an account</Link>
        </div>
      )}
      <div className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur md:px-8">
        <div className="lg:hidden"><Link to="/dashboard" aria-label="Yukt overview" className="block rounded-md p-1"><Mark /></Link></div>
        <button onClick={() => setBar(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border bg-card px-3 text-left text-sm text-muted-foreground transition-colors hover:border-input md:max-w-md">
          <Search className="h-4 w-4 shrink-0" aria-hidden /><span className="truncate">Ask AI or search</span><kbd className="ml-auto hidden rounded border px-1.5 font-body text-xs md:block">⌘K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-1">
          {space.options.length > 1 && (
            <select aria-label="Whose accounts to show" className="h-10 max-w-[7.5rem] rounded-md border bg-card px-2 text-sm sm:max-w-[12rem]" value={space.ownerId} onChange={(e) => space.switchTo(e.target.value)}>
              {space.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          )}
          <Button variant="ghost" size="icon" className="hidden sm:inline-flex" onClick={toggle} aria-label={dark ? "Use light colours" : "Use dark colours"}>{dark ? <Sun /> : <Moon />}</Button>
          <Alerts />
        </div>
      </div>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1180px] px-4 pb-28 pt-7 focus-visible:ring-0 focus-visible:ring-offset-0 md:px-8 lg:pb-16">
        <ErrorBoundary key={pathname}><Suspense fallback={<Loading />}><Outlet /></Suspense></ErrorBoundary>
      </main>

      <nav aria-label="Shortcuts" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        {TABS.map(([to, name, Icon]) => (
          <NavLink key={to} to={to} end={to === "/dashboard"} className={({ isActive }) => cn("relative flex flex-col items-center gap-0.5 py-2 text-xs focus-visible:ring-inset", isActive ? "font-semibold text-primary" : "text-muted-foreground")}>
            <Icon className="h-5 w-5" aria-hidden />{name}
            {name === "Messages" && unread > 0 && <span className="absolute right-[calc(50%-14px)] top-1.5 h-2 w-2 rounded-full bg-primary"><span className="sr-only">{unread} unread</span></span>}
          </NavLink>
        ))}
        <button onClick={() => setMenu(true)} className="flex flex-col items-center gap-0.5 py-2 text-xs text-muted-foreground focus-visible:ring-inset"><Menu className="h-5 w-5" aria-hidden />More</button>
      </nav>
      <Suspense>{bar && <CommandBar open={bar} onOpenChange={setBar} />}</Suspense>
    </div>
  );
}
