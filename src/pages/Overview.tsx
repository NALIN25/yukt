import { ArrowRight, CircleCheck } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Empty, Loading, PageHeader, Panel, PlatformIcon, Stat, Stats, Delta } from "@/components/app/bits";
import { DailyPlan } from "@/components/app/DailyPlan";
import { ConnectMeta } from "@/components/app/ConnectMeta";
import { RosterTable, useRoster } from "@/components/app/RosterTable";
import { Trend } from "@/components/app/charts";
import { useUnread } from "@/components/app/Shell";
import { Button } from "@/components/ui/button";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { compact, due, inr, inrShort, percent, shortDate } from "@/lib/format";
import { KINDS } from "@/lib/platforms";
import { bestSlot, buckets, change, engagement, inWindow, sum } from "@/lib/stats";
import { useList } from "@/lib/store";

interface Todo { text: string; to: string; when?: string }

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
  const reach = sum(accounts.rows.filter((a) => a.platform !== "whatsapp"), (a) => a.followers);
  const slot = useMemo(() => bestSlot(published), [published]);
  const trend = useMemo(() => buckets(published, (c) => c.published_at, (c) => c.views, 90).map((b) => ({ label: shortDate(b.start), detail: `${shortDate(b.start)} to ${shortDate(b.end)}`, value: b.value })), [published]);
  const planned = content.rows.filter((c) => c.status === "scheduled" && c.scheduled_for).sort((a, b) => a.scheduled_for!.localeCompare(b.scheduled_for!)).slice(0, 4);
  const best = [...now].sort((a, b) => b.views - a.views)[0];

  const todos: Todo[] = [];
  const title = (id: string) => contracts.find((c) => c.id === id)?.title;
  for (const c of contracts) if (c.status === "draft" && c.creator_id === ownerId) todos.push({ text: `Answer the offer "${c.title}" for ${inr(c.total_amount)}`, to: "/dashboard/contracts" });
  for (const m of milestones) {
    const c = contracts.find((x) => x.id === m.contract_id)!;
    if (c.status !== "active") continue;
    if (c.brand_id === ownerId && m.status === "in_review") todos.push({ text: `Review "${m.title}" on ${title(c.id)}`, to: "/dashboard/contracts" });
    if (c.brand_id === ownerId && m.status === "approved") todos.push({ text: `Pay ${inr(m.amount)} for "${m.title}" on ${title(c.id)}`, to: "/dashboard/contracts" });
    if (c.creator_id === ownerId && m.status === "pending") todos.push({ text: `Send work for "${m.title}" on ${title(c.id)}`, to: "/dashboard/contracts", when: c.deadline ? due(c.deadline) : undefined });
  }
  if (isMine) {
    if (applications.length) todos.push({ text: `${applications.length} ${applications.length === 1 ? "application" : "applications"} waiting for your decision`, to: "/dashboard/campaigns" });
    const invites = team.filter((t) => t.status === "invited" && t.initiated_by !== userId).length;
    if (invites) todos.push({ text: `${invites} team ${invites === 1 ? "request" : "requests"} to answer`, to: "/dashboard/team" });
    if (unread.length) todos.push({ text: `${unread.length} unread ${unread.length === 1 ? "message" : "messages"}`, to: "/dashboard/messages" });
  }

  const clients = isMine && profile!.role !== "creator" ? roster.rows : [];
  const fresh = isMine && !clients.length && !accounts.rows.length && !content.rows.length;
  if (accounts.loading || content.loading) return <Loading />;
  const brand = owner.role === "brand";
  return (
    <>
      <PageHeader title={isMine ? `Hello, ${profile!.name.split(" ")[0]}` : owner.name} note={isMine ? undefined : "You are working on this person's accounts."}>
        <Button asChild variant="outline"><Link to={brand ? "/dashboard/campaigns" : "/dashboard/content"}>{brand ? "Your campaigns" : "Plan content"}</Link></Button>
        <Button asChild><Link to="/dashboard/ai">Open AI studio</Link></Button>
      </PageHeader>
      {fresh ? (
        <div className="space-y-5">
        <ConnectMeta />
        <Panel title="Get set up">
          <ol className="divide-y">
            {[["Add your accounts", "Your handles and follower counts, or connect them for automatic numbers.", "/dashboard/accounts"], ["Add something you posted", "Analytics needs a few posts to say anything useful.", "/dashboard/content"], [brand ? "Post your first campaign" : "Find someone to work with", brand ? "Creators apply, you choose." : "Brands, creators and managers are all in Discover.", brand ? "/dashboard/campaigns" : "/dashboard/discover"]].map(([name, text, to]) => (
              <li key={to}><Link to={to} className="group flex items-center gap-4 rounded-md py-4"><span className="flex-1"><span className="block font-medium group-hover:text-primary">{name}</span><span className="text-muted-foreground">{text}</span></span><ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden /></Link></li>
            ))}
          </ol>
        </Panel>
        </div>
      ) : (
        <div className="space-y-5">
          {clients.length > 0 && <Panel title={profile!.role === "brand" ? "Creators working with you" : "Everyone you manage"} action={<Link className="rounded text-sm text-primary hover:underline" to="/dashboard/roster">See all</Link>}><RosterTable rows={clients.slice(0, 5)} /></Panel>}
          {published.length > 2 && <DailyPlan key={ownerId} />}
          {!(clients.length && !published.length) && <Stats>
            <Stat label="Followers, all platforms" value={reach} format={compact}><span className="flex gap-1">{accounts.rows.map((a) => <PlatformIcon key={a.id} id={a.platform} size={20} className="rounded" />)}</span></Stat>
            <Stat label="Views on posts, last 30 days" value={sum(now, (c) => c.views)} format={compact}><Delta value={change(sum(now, (c) => c.views), sum(before, (c) => c.views))} /></Stat>
            <Stat label="Engagement, last 30 days" value={engagement(now) ?? "None yet"} format={percent}><span className="text-sm text-muted-foreground">Likes, comments, shares and saves per view</span></Stat>
            {canSeeMoney && !brand && <Stat label="Income, last 30 days" value={sum(income, (r) => r.amount)} format={inrShort}><Delta value={change(sum(income, (r) => r.amount), sum(incomeBefore, (r) => r.amount))} /></Stat>}
          </Stats>}
          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <Panel title="Needs you">
              {todos.length ? (
                <ul className="-my-1 divide-y">{todos.slice(0, 7).map((t) => <li key={t.text}><Link to={t.to} className="group flex items-center gap-3 rounded-md py-3"><span className="flex-1 group-hover:text-primary">{t.text}</span>{t.when && <span className="text-sm text-muted-foreground">{t.when}</span>}<ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /></Link></li>)}</ul>
              ) : <p className="flex items-center gap-2 text-muted-foreground"><CircleCheck className="h-5 w-5 text-success" aria-hidden />Nothing is waiting for you.</p>}
            </Panel>
            <Panel title="Coming up" action={<Link className="rounded text-sm text-primary hover:underline" to="/dashboard/content">Calendar</Link>}>
              {planned.length ? <ul className="space-y-4">{planned.map((c) => <li key={c.id} className="flex items-start gap-3"><PlatformIcon id={c.platform} size={32} /><div className="min-w-0"><p className="font-medium leading-snug">{c.title}</p><p className="text-sm text-muted-foreground">{KINDS[c.kind]}, {due(c.scheduled_for!)}</p></div></li>)}</ul> : <p className="text-muted-foreground">No posts planned. Give an idea a date and it shows up here.</p>}
            </Panel>
          </div>
          {published.length > 0 && (
            <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
              <Panel title="Views by week posted" action={<Link className="rounded text-sm text-primary hover:underline" to="/dashboard/analytics">All analytics</Link>}><Trend type="bar" data={trend} name="views" format={compact} /></Panel>
              <Panel title="What stands out">
                <ul className="space-y-4">
                  {best && <li><p className="text-sm text-muted-foreground">Best post in 30 days</p><p className="font-medium">{best.title}</p><p className="text-sm">{compact(best.views)} views</p></li>}
                  {slot && <li><p className="text-sm text-muted-foreground">Your strongest time</p><p className="font-medium">{slot.slot}</p><p className="text-sm">{slot.times.toFixed(1)}× your average views, from {slot.posts} posts</p></li>}
                  {!best && !slot && <li className="text-muted-foreground">Post a little more and patterns will show here.</li>}
                </ul>
              </Panel>
            </div>
          )}
          {!published.length && !clients.length && <Panel><Empty title="No posts yet" action={<Button asChild variant="outline"><Link to="/dashboard/content">Add a post</Link></Button>}>Add a published post, or connect an account, to see views and engagement.</Empty></Panel>}
        </div>
      )}
    </>
  );
}
