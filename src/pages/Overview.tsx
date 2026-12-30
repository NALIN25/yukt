import { ArrowRight } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Empty, Loading, PageHeader, Panel, PlatformIcon, Delta } from "@/components/app/bits";
import { DailyPlan } from "@/components/app/DailyPlan";
import { ConnectMeta } from "@/components/app/ConnectMeta";
import { RosterTable, useRoster } from "@/components/app/RosterTable";
import { Trend } from "@/components/app/charts";
import { useUnread } from "@/components/app/Shell";
import { Button } from "@/components/ui/button";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { clock, compact, due, inr, percent, shortDate } from "@/lib/format";
import { PLATFORMS } from "@/lib/platforms";
import { bestSlot, buckets, change, engagement, inWindow, sum } from "@/lib/stats";
import { useList } from "@/lib/store";
import type { ContentItem, SocialAccount } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Todo { act: string; about: string; to: string; by?: string | null; amount?: number }

/** What the person has to do, soonest first. */
function Todos({ rows }: { rows: Todo[] }) {
  if (!rows.length) return <p className="text-muted-foreground">Nothing is waiting for you.</p>;
  return (
    <ul className="-mt-2 divide-y">
      {rows.slice(0, 8).map((t) => (
        <li key={t.act + t.about}>
          <Link to={t.to} className="group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-5 py-2.5 focus-visible:ring-inset sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
            <span className="font-medium max-sm:col-span-2">{t.act}</span>
            <span className="min-w-0 group-hover:underline">{t.about}</span>
            <span className="text-right text-sm tabular-nums">{t.amount !== undefined && <span className="block font-medium">{inr(t.amount)}</span>}{t.by && <span className="block text-muted-foreground">{due(t.by)}</span>}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The next seven days, one column each. Phones list only the days that have something. */
function Week({ posts }: { posts: ContentItem[] }) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const on = (d: Date) => posts.filter((c) => new Date(c.scheduled_for!).toDateString() === d.toDateString());
  const any = days.some((d) => on(d).length);
  return (
    <>
      <ol className={cn("grid md:grid-cols-7", !any && "max-md:hidden")}>
        {days.map((d, i) => {
          const list = on(d);
          return (
            <li key={i} className={cn("min-w-0 border-border max-md:flex max-md:gap-4 max-md:border-b max-md:py-3 md:min-h-28 md:px-3 md:[&:not(:first-child)]:border-l md:first:pl-0", !list.length && "max-md:hidden")}>
              <p className={cn("text-sm max-md:w-16 max-md:shrink-0", i ? "text-muted-foreground" : "font-semibold")}>{i ? d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" }) : "Today"}</p>
              <div className="min-w-0 space-y-2 md:mt-2">
                {list.map((c) => <Link key={c.id} to="/dashboard/content" className="group block text-sm"><span className="flex items-center gap-1.5 text-muted-foreground"><PlatformIcon id={c.platform} size={16} className="rounded" />{clock(c.scheduled_for!)}</span><span className="line-clamp-3 leading-snug group-hover:underline">{c.title}</span></Link>)}
              </div>
            </li>
          );
        })}
      </ol>
      {!any && <p className="text-muted-foreground md:mt-3">No posts have a date in the next seven days.</p>}
    </>
  );
}

/** One line for each platform, so the numbers can be compared instead of admired. */
function Platforms({ accounts, now, before }: { accounts: SocialAccount[]; now: ContentItem[]; before: ContentItem[] }) {
  const ids = [...new Set([...accounts.map((a) => a.platform), ...now.map((c) => c.platform)])].filter((p) => p !== "whatsapp");
  const line = (key: string, name: ReactNode, a: SocialAccount[], n: ContentItem[], b: ContentItem[]) => {
    const views = sum(n, (c) => c.views);
    const move = change(views, sum(b, (c) => c.views));
    const rate = engagement(n);
    return (
      <tr key={key} className="border-t last:font-medium">
        <th scope="row" className="py-2.5 pr-3 text-left [font-weight:inherit]">{name}</th>
        <td>{compact(sum(a, (x) => x.followers))}</td><td>{n.length}</td><td>{compact(views)}</td>
        <td className={move === null || Math.abs(move) < 0.5 ? "text-muted-foreground" : move > 0 ? "text-success" : "text-destructive"}>{move === null ? (views ? "New" : "None") : Math.abs(move) < 0.5 ? "Same" : `${move > 0 ? "+" : "−"}${Math.min(999, Math.abs(move)).toFixed(0)}%`}</td>
        <td>{rate === null ? "None" : percent(rate)}</td>
      </tr>
    );
  };
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Numbers by platform">
      <table className="w-full text-sm tabular-nums [&_td]:pl-3 max-sm:[&_td:nth-child(3)]:hidden max-sm:[&_th:nth-child(3)]:hidden max-sm:[&_td]:pl-1.5 max-sm:[&_th]:pl-1.5 max-sm:[&_th:first-child]:pl-0 [&_td]:text-right">
        <thead><tr className="text-muted-foreground">{["Platform", "Followers", "Posts", "Views", "Change", "Engagement"].map((h, i) => <th key={h} scope="col" className={cn("pb-2 font-normal", i ? "pl-3 text-right" : "text-left")}>{h}</th>)}</tr></thead>
        <tbody>
          {ids.map((p) => line(p, <span className="flex items-center gap-2"><PlatformIcon id={p} size={18} className="rounded max-sm:hidden" />{PLATFORMS[p].name}</span>, accounts.filter((a) => a.platform === p), now.filter((c) => c.platform === p), before.filter((c) => c.platform === p)))}
          {ids.length > 1 && line("all", "All", accounts.filter((a) => a.platform !== "whatsapp"), now, before)}
        </tbody>
      </table>
    </div>
  );
}

export default function Overview() {
  const { userId, profile } = useAuth();
  const { ownerId, owner, isMine, canSeeMoney } = useWorkspace();
  const mine = { eq: { user_id: ownerId } };
  const accounts = useList("social_accounts", mine);
  const content = useList("content_items", mine);
  const { rows: revenue } = useList("revenue_entries", mine, canSeeMoney);
  const { rows: contracts } = useList("contracts", { any: [["brand_id", ownerId], ["creator_id", ownerId]] }, canSeeMoney);
  const { rows: milestones } = useList("milestones", { in: ["contract_id", contracts.map((c) => c.id)] });
  const { rows: team } = useList("team_members", { any: [["owner_id", userId!], ["member_id", userId!]] });
  const { rows: campaigns } = useList("campaigns", { eq: { brand_id: owner.id } });
  const { rows: applications } = useList("campaign_applications", { in: ["campaign_id", campaigns.map((c) => c.id)], eq: { status: "pending" } }, isMine);
  const unread = useUnread();
  const roster = useRoster();

  const published = useMemo(() => content.rows.filter((c) => c.status === "published"), [content.rows]);
  const now = inWindow(published, (c) => c.published_at, 30);
  const before = inWindow(published, (c) => c.published_at, 30, 30);
  const income = inWindow(revenue, (r) => r.received_on, 30);
  const incomeBefore = inWindow(revenue, (r) => r.received_on, 30, 30);
  const brand = owner.role === "brand";
  const paid = canSeeMoney && !brand && revenue.length > 0;
  const earned = sum(income, (r) => r.amount);
  const slot = useMemo(() => bestSlot(published), [published]);
  const trend = useMemo(() => buckets(published, (c) => c.published_at, (c) => c.views, 90).map((b) => ({ label: shortDate(b.start), detail: `${shortDate(b.start)} to ${shortDate(b.end)}`, value: b.value })), [published]);
  const planned = content.rows.filter((c) => c.status === "scheduled" && c.scheduled_for).sort((a, b) => a.scheduled_for!.localeCompare(b.scheduled_for!));
  const best = [...now].sort((a, b) => b.views - a.views)[0];

  const todos: Todo[] = [];
  const deals = "/dashboard/contracts";
  for (const c of contracts) if (c.status === "draft" && c.creator_id === ownerId) todos.push({ act: "Answer offer", about: c.title, to: deals, by: c.deadline, amount: c.total_amount });
  for (const m of milestones) {
    const c = contracts.find((x) => x.id === m.contract_id)!;
    if (c.status !== "active") continue;
    const job = { about: `${m.title}, ${c.title}`, to: deals, amount: m.amount };
    if (c.brand_id === ownerId && m.status === "in_review") todos.push({ act: "Review", ...job, by: c.deadline });
    if (c.brand_id === ownerId && m.status === "approved") todos.push({ act: "Pay", ...job });
    if (c.creator_id === ownerId && m.status === "pending") todos.push({ act: "Send work", ...job, by: c.deadline });
  }
  if (isMine) {
    if (applications.length) todos.push({ act: "Decide", about: `${applications.length} campaign ${applications.length === 1 ? "application" : "applications"}`, to: "/dashboard/campaigns" });
    const invites = team.filter((t) => t.status === "invited" && t.initiated_by !== userId).length;
    if (invites) todos.push({ act: "Answer", about: `${invites} team ${invites === 1 ? "request" : "requests"}`, to: "/dashboard/team" });
    if (unread.length) todos.push({ act: "Read", about: `${unread.length} new ${unread.length === 1 ? "message" : "messages"}`, to: "/dashboard/messages" });
  }
  todos.sort((a, b) => (a.by || "9").localeCompare(b.by || "9"));

  const clients = isMine && profile!.role !== "creator" ? roster.rows : [];
  const fresh = isMine && !clients.length && !accounts.rows.length && !content.rows.length;
  if (accounts.loading || content.loading) return <Loading />;
  return (
    <>
      <PageHeader title={isMine ? new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) : owner.name} tab="Overview" note={isMine ? undefined : "You are working on this person's accounts."}>
        <Button asChild><Link to={brand ? "/dashboard/campaigns" : "/dashboard/content"}>{brand ? "Your campaigns" : "Plan a post"}</Link></Button>
      </PageHeader>
      {fresh ? (
        <div className="space-y-9">
        <ConnectMeta />
        <Panel title="Get set up">
          <ol className="divide-y">
            {[["Add your accounts", "Your handles and follower counts, or connect them for automatic numbers.", "/dashboard/accounts"], ["Add something you posted", "Analytics needs a few posts to say anything useful.", "/dashboard/content"], [brand ? "Post your first campaign" : "Find someone to work with", brand ? "Creators apply, you choose." : "Brands, creators and managers are all in Discover.", brand ? "/dashboard/campaigns" : "/dashboard/discover"]].map(([name, text, to]) => (
              <li key={to}><Link to={to} className="group flex items-center gap-4 rounded-md py-4"><span className="flex-1"><span className="block font-medium group-hover:underline">{name}</span><span className="text-muted-foreground">{text}</span></span><ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden /></Link></li>
            ))}
          </ol>
        </Panel>
        </div>
      ) : (
        <div className="space-y-9">
          {clients.length > 0 && <Panel title={profile!.role === "brand" ? "Creators working with you" : "Everyone you manage"} action={<Link className="text-link text-sm" to="/dashboard/roster">See all</Link>}><RosterTable rows={clients.slice(0, 5)} /></Panel>}
          <div className={cn("grid gap-x-12 gap-y-9", (best || slot || paid) && "lg:grid-cols-[1.7fr_1fr]")}>
            <Panel title="Needs you"><Todos rows={todos} /></Panel>
            {(best || slot || paid) && (
              <Panel title="Last 30 days">
                <dl className="space-y-4">
                  {paid && <div><dt className="text-sm text-muted-foreground">Income</dt><dd className="font-medium"><Link className="hover:underline" to="/dashboard/revenue">{inr(earned)}</Link></dd><dd><Delta value={change(earned, sum(incomeBefore, (r) => r.amount))} /></dd></div>}
                  {best && <div><dt className="text-sm text-muted-foreground">Most watched</dt><dd className="font-medium">{best.title}</dd><dd className="text-sm">{compact(best.views)} views</dd></div>}
                  {slot && <div><dt className="text-sm text-muted-foreground">Best time to post, from {slot.posts} posts</dt><dd className="font-medium">{slot.slot}</dd><dd className="text-sm">{slot.times.toFixed(1)}× your average views</dd></div>}
                </dl>
              </Panel>
            )}
          </div>
          {content.rows.length > 0 && <Panel title="Next seven days" action={<Link className="text-link text-sm" to="/dashboard/content">Calendar</Link>}><Week posts={planned} /></Panel>}
          {published.length > 2 && <DailyPlan key={ownerId} />}
          {published.length > 0 && (
            <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
              <Panel title="Platforms, last 30 days" action={<Link className="text-link text-sm" to="/dashboard/analytics">Analytics</Link>}><Platforms accounts={accounts.rows} now={now} before={before} /></Panel>
              <Panel title="Views by week posted"><Trend type="bar" data={trend} name="views" format={compact} height={210} /></Panel>
            </div>
          )}
          {!published.length && !clients.length && <Panel><Empty title="No posts yet" action={<Button asChild variant="outline"><Link to="/dashboard/content">Add a post</Link></Button>}>Add a published post, or connect an account, to see views and engagement.</Empty></Panel>}
        </div>
      )}
    </>
  );
}
