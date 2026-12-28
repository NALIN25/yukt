import { BarChart3 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Answer } from "@/components/app/Answer";
import { Delta, Empty, Loading, PageHeader, Panel, PlatformIcon, Problem, Segmented, Stat, Stats } from "@/components/app/bits";
import { Bars, Trend } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/contexts/AuthContext";
import { useAi } from "@/lib/ai";
import { compact, inr, percent, shortDate } from "@/lib/format";
import { KINDS, PLATFORMS } from "@/lib/platforms";
import { audience, bestSlot, buckets, change, engagement, groupTotals, interactions, inWindow, sum } from "@/lib/stats";
import { useList } from "@/lib/store";
import { summary, topPosts } from "@/lib/summary";
import type { ContentItem, ContentKind, PlatformId } from "@/lib/types";

type Sort = "views" | "engagement" | "shares" | "published_at";
const score = (c: ContentItem, s: Sort) => (s === "engagement" ? (c.views ? interactions(c) / c.views : 0) : s === "published_at" ? Date.parse(c.published_at!) : c[s]);

export default function Analytics() {
  const { ownerId, canSeeMoney } = useWorkspace();
  const [days, setDays] = useState<"30" | "90" | "365">("90");
  const [platform, setPlatform] = useState<PlatformId | "all">("all");
  const [kind, setKind] = useState<ContentKind | "all">("all");
  const [sort, setSort] = useState<Sort>("views");
  const ai = useAi();
  const mine = { eq: { user_id: ownerId } };
  const { rows, loading, error } = useList("content_items", { eq: { user_id: ownerId, status: "published" } });
  const { rows: snaps } = useList("account_snapshots", { ...mine, order: ["day", "desc"], limit: 1000 });
  const { rows: accounts } = useList("social_accounts", mine);

  const n = Number(days);
  const picked = useMemo(() => rows.filter((c) => (platform === "all" || c.platform === platform) && (kind === "all" || c.kind === kind)), [rows, platform, kind]);
  const now = useMemo(() => inWindow(picked, (c) => c.published_at, n), [picked, n]);
  const before = useMemo(() => inWindow(picked, (c) => c.published_at, n, n), [picked, n]);
  const trend = useMemo(() => buckets(picked, (c) => c.published_at, (c) => c.views, n).map((b) => ({ label: n === 365 ? b.start.toLocaleDateString("en-IN", { month: "short" }) : shortDate(b.start), detail: `${shortDate(b.start)} to ${shortDate(b.end)}`, value: b.value })), [picked, n]);
  const growth = useMemo(() => {
    const ids = new Set(accounts.filter((a) => (platform === "all" ? a.platform !== "whatsapp" : a.platform === platform)).map((a) => a.id));
    const from = Date.now() - n * 86_400_000;
    return audience(snaps.filter((s) => ids.has(s.account_id))).filter((d) => Date.parse(d.day) >= from).map((d) => ({ label: shortDate(d.day), value: d.value }));
  }, [snaps, accounts, platform, n]);
  if (loading) return <Loading />;
  if (error) return <Problem error={error} />;

  const views = sum(now, (c) => c.views);
  const total = sum(now, interactions);
  const average = (list: ContentItem[], key: (c: ContentItem) => string) => groupTotals(list, key, (c) => c.views).map((g) => ({ ...g, value: g.value / list.filter((c) => key(c) === g.key).length })).sort((a, b) => b.value - a.value);
  const usedPlatforms = [...new Set(rows.map((c) => c.platform))];
  const usedKinds = [...new Set(rows.map((c) => c.kind))];
  const slot = bestSlot(picked);
  const minutes = sum(now, (c) => c.watch_minutes);
  const ads = sum(now, (c) => c.revenue);
  const table = [...now].sort((a, b) => score(b, sort) - score(a, sort)).slice(0, 25);
  return (
    <>
      <PageHeader title="Analytics" note="Every reel, short, video and post you have published, in one report." />
      {!rows.length ? (
        <Panel><Empty icon={BarChart3} title="No published posts yet" action={<><Button asChild><Link to="/dashboard/accounts">Connect an account</Link></Button><Button asChild variant="outline"><Link to="/dashboard/content">Add a post yourself</Link></Button></>}>Connect Instagram, Facebook or YouTube and your posts arrive on their own.</Empty></Panel>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label="Period" value={days} onChange={setDays} options={[["30", "30 days"], ["90", "90 days"], ["365", "12 months"]]} />
            <select aria-label="Platform" className="native-select w-auto" value={platform} onChange={(e) => setPlatform(e.target.value as PlatformId)}><option value="all">All platforms</option>{usedPlatforms.map((p) => <option key={p} value={p}>{PLATFORMS[p].name}</option>)}</select>
            <select aria-label="Format" className="native-select w-auto" value={kind} onChange={(e) => setKind(e.target.value as ContentKind)}><option value="all">All formats</option>{usedKinds.map((k) => <option key={k} value={k}>{KINDS[k]}s</option>)}</select>
          </div>
          <Stats>
            <Stat label="Views" value={compact(views)}><Delta value={change(views, sum(before, (c) => c.views))} /></Stat>
            <Stat label="Engagement" value={engagement(now) === null ? "None yet" : percent(engagement(now)!)}><span className="text-sm text-muted-foreground">{compact(total)} likes, comments, shares and saves</span></Stat>
            <Stat label="Posts" value={now.length}><span className="text-sm text-muted-foreground">{now.length ? `${compact(views / now.length)} views each on average` : "None in this period"}</span></Stat>
            {minutes > 0 && <Stat label="Watch time" value={`${compact(minutes / 60)} h`}>{canSeeMoney && ads > 0 && <span className="text-sm text-muted-foreground">{inr(ads)} estimated YouTube ad income</span>}</Stat>}
          </Stats>
          <Panel title="Views by date posted"><Trend type="bar" data={trend} name="views" format={compact} height={280} /></Panel>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Average views by platform">{now.length ? <Bars format={compact} rows={average(now, (c) => c.platform).map((g) => ({ ...g, label: <><PlatformIcon id={g.key as PlatformId} size={20} className="rounded" />{PLATFORMS[g.key as PlatformId].name}</> }))} /> : <p className="text-muted-foreground">No posts in this period.</p>}</Panel>
            <Panel title="Average views by format">{now.length ? <Bars format={compact} rows={average(now, (c) => c.kind).map((g) => ({ ...g, label: KINDS[g.key as ContentKind] }))} /> : <p className="text-muted-foreground">No posts in this period.</p>}{slot && <p className="mt-5 border-t pt-4"><b className="font-semibold">{slot.slot}</b> is your strongest time: {slot.times.toFixed(1)}× your average views, from {slot.posts} posts.</p>}</Panel>
          </div>
          {growth.length > 1 && <Panel title="Follower growth"><Trend data={growth} name="followers" format={compact} /></Panel>}
          <Panel title="What it means" action={<Button size="sm" disabled={ai.running} onClick={async () => ai.run("insights", { period: `last ${n} days`, account: await summary(ownerId, canSeeMoney), posts_in_view: topPosts(now, 15) })}>{ai.text ? "Explain again" : "Explain my numbers"}</Button>}>
            {ai.text || ai.error || ai.running ? <Answer ai={ai} waiting="Reading your numbers" /> : <p className="text-muted-foreground">AI reads this report and tells you what worked, what to do next and what to watch.</p>}
          </Panel>
          <Panel title="Posts" action={<select aria-label="Sort posts by" className="native-select h-9 w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="views">Most views</option><option value="engagement">Best engagement</option><option value="shares">Most shares</option><option value="published_at">Newest</option></select>}>
            <div className="-mx-5 overflow-x-auto px-5" tabIndex={0} role="region" aria-label="Posts table">
              <table className="w-full min-w-[560px] sm:min-w-[640px] text-sm">
                <thead><tr className="text-left text-muted-foreground">{["Post", "Views", "Engagement", "Likes", "Comments", "Shares"].map((h, i) => <th key={h} className={`pb-2 font-medium ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {table.map((c) => (
                    <tr key={c.id} className="border-t">
                      <td className="py-3 pr-4"><div className="flex items-center gap-3"><PlatformIcon id={c.platform} /><div className="min-w-0"><p className="line-clamp-2 max-w-[8.5rem] sm:line-clamp-1 sm:max-w-xs font-medium">{c.url ? <a className="hover:underline" href={c.url} target="_blank" rel="noreferrer">{c.title}</a> : c.title}</p><p className="text-muted-foreground">{KINDS[c.kind]}, {shortDate(c.published_at!)}</p></div></div></td>
                      <td className="text-right tabular-nums">{compact(c.views)}</td><td className="text-right tabular-nums">{c.views ? percent((100 * interactions(c)) / c.views) : "None"}</td><td className="text-right tabular-nums">{compact(c.likes)}</td><td className="text-right tabular-nums">{compact(c.comments)}</td><td className="text-right tabular-nums">{compact(c.shares)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!table.length && <p className="py-6 text-center text-muted-foreground">No posts match these filters.</p>}
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
