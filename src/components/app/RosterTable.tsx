import { ArrowRight } from "lucide-react";
import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { compact, due, inr, inrShort, percent } from "@/lib/format";
import { TEAM_ROLES } from "@/lib/platforms";
import { change, engagement, inWindow, sum } from "@/lib/stats";
import { useList } from "@/lib/store";
import type { PlatformId, Profile, TeamRole } from "@/lib/types";
import { Face, PlatformIcon, Tag } from "./bits";

export interface RosterRow {
  person: Profile; platforms: PlatformId[]; followers: number;
  /** Set when you are on their team. */
  managed?: { role: TeamRole; views: number; trend: number | null; engagement: number | null; income: number | null; next: { title: string; when: string } | null };
  /** Set when you are the brand paying them. */
  hired?: { deals: number; total: number; paid: number; deadline: string | null };
  todo: string[];
}
const say = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Every person whose accounts you run, and every creator on contract with you. */
export function useRoster() {
  const { userId } = useAuth();
  const { rows: teams, loading } = useList("team_members", { eq: { member_id: userId, status: "active" } });
  const { rows: contracts, loading: more } = useList("contracts", { eq: { brand_id: userId } });
  const running = useMemo(() => teams.map((t) => t.owner_id), [teams]);
  const live = useMemo(() => contracts.filter((c) => c.status !== "cancelled"), [contracts]);
  const ids = useMemo(() => [...new Set([...running, ...live.map((c) => c.creator_id)])], [running, live]);
  const { rows: people } = useList("profiles", { in: ["user_id", ids] });
  const { rows: accounts } = useList("social_accounts", { in: ["user_id", ids] });
  const { rows: content } = useList("content_items", { in: ["user_id", running], order: ["created_at", "desc"], limit: 1000 });
  const { rows: income } = useList("revenue_entries", { in: ["user_id", running], order: ["received_on", "desc"], limit: 1000 });
  const { rows: theirs } = useList("contracts", { in: ["creator_id", running] });
  const { rows: steps } = useList("milestones", { in: ["contract_id", [...new Set([...live, ...theirs].map((c) => c.id))]] });

  const rows = useMemo(() => people.map((person): RosterRow => {
    const id = person.user_id;
    const mine = accounts.filter((a) => a.user_id === id && a.platform !== "whatsapp");
    const row: RosterRow = { person, platforms: [...new Set(mine.map((a) => a.platform))], followers: sum(mine, (a) => a.followers), todo: [] };
    const team = teams.find((t) => t.owner_id === id);
    if (team) {
      const posts = content.filter((c) => c.user_id === id);
      const out = posts.filter((c) => c.status === "published");
      const now = inWindow(out, (c) => c.published_at, 30);
      const next = posts.filter((c) => c.status === "scheduled" && c.scheduled_for && Date.parse(c.scheduled_for) > Date.now()).sort((a, b) => a.scheduled_for!.localeCompare(b.scheduled_for!))[0];
      const money = team.role !== "editor";
      row.managed = {
        role: team.role, views: sum(now, (c) => c.views), trend: change(sum(now, (c) => c.views), sum(inWindow(out, (c) => c.published_at, 30, 30), (c) => c.views)), engagement: engagement(now),
        income: money ? sum(inWindow(income.filter((r) => r.user_id === id), (r) => r.received_on, 30), (r) => r.amount) : null,
        next: next ? { title: next.title, when: next.scheduled_for! } : null,
      };
      const late = posts.filter((c) => c.status === "scheduled" && c.scheduled_for && Date.parse(c.scheduled_for) < Date.now() - 86_400_000).length;
      if (late) row.todo.push(`${say(late, "planned post")} past its date`);
      if (!next && person.role === "creator") row.todo.push("Nothing planned");
      if (mine.some((a) => a.sync_error)) row.todo.push("An account needs connecting again");
      const offers = theirs.filter((c) => c.creator_id === id && c.status === "draft").length;
      if (offers) row.todo.push(`${say(offers, "offer")} to answer`);
    }
    const deals = live.filter((c) => c.creator_id === id);
    if (deals.length) {
      const parts = steps.filter((m) => deals.some((c) => c.id === m.contract_id));
      const signed = deals.filter((c) => c.status !== "draft");
      const open = deals.filter((c) => c.status === "active" && c.deadline).map((c) => c.deadline!).sort();
      row.hired = { deals: deals.length, total: sum(signed, (c) => c.total_amount), paid: sum(parts.filter((m) => m.status === "paid"), (m) => m.amount), deadline: open[0] ?? null };
      const review = parts.filter((m) => m.status === "in_review").length;
      const pay = parts.filter((m) => m.status === "approved").length;
      if (review) row.todo.push(`${say(review, "piece")} of work to review`);
      if (pay) row.todo.push(`${say(pay, "payment")} to make`);
      const waiting = deals.length - signed.length;
      if (waiting) row.todo.push(`${say(waiting, "offer")} waiting for their answer`);
    }
    return row;
  }).sort((a, b) => b.todo.length - a.todo.length || b.followers - a.followers), [people, accounts, content, income, theirs, steps, teams, live]);
  return { rows, loading: loading || more };
}

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="truncate font-medium tabular-nums">{children}</dd></div>;

export function RosterTable({ rows }: { rows: RosterRow[] }) {
  const { switchTo } = useWorkspace();
  const go = useNavigate();
  return (
    <ul className="settle -my-4 divide-y">
      {rows.map(({ person, platforms, followers, managed, hired, todo }) => (
        <li key={person.user_id} className="grid items-center gap-x-6 gap-y-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1.25fr)_minmax(0,2fr)_8.5rem]">
          <div className="flex min-w-0 items-center gap-3">
            <Face person={person} size={44} />
            <div className="min-w-0"><Link to={`/dashboard/people/${person.user_id}`} className="block truncate rounded font-medium hover:underline">{person.name}</Link><p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">{platforms.slice(0, 4).map((p) => <PlatformIcon key={p} id={p} size={18} className="rounded" />)}<span className="ml-0.5 truncate">{compact(followers)}{managed && `, you are ${TEAM_ROLES[managed.role].name.toLowerCase()}`}</span></p></div>
          </div>
          <div className="min-w-0 sm:order-last sm:col-span-2 xl:order-none xl:col-span-1">
            <dl className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
              {managed && <>
                <Fact label="Views, 30 days">{compact(managed.views)}{managed.trend !== null && Math.abs(managed.trend) >= 1 && <span className={managed.trend > 0 ? "ml-1.5 text-sm text-success" : "ml-1.5 text-sm text-destructive"}>{managed.trend > 0 ? "+" : "−"}{Math.min(999, Math.abs(managed.trend)).toFixed(0)}%</span>}</Fact>
                <Fact label="Engagement">{managed.engagement === null ? "None yet" : percent(managed.engagement)}</Fact>
                <Fact label="Income, 30 days">{managed.income === null ? "Not shared" : inrShort(managed.income)}</Fact>
                <Fact label="Next post">{managed.next ? <span title={managed.next.title}>{due(managed.next.when)}</span> : "None"}</Fact>
              </>}
              {hired && !managed && <>
                <Fact label="Contracts">{hired.deals}</Fact>
                <Fact label="Agreed">{inr(hired.total)}</Fact>
                <Fact label="Paid so far">{inr(hired.paid)}</Fact>
                <Fact label="Due">{hired.deadline ? due(hired.deadline) : "No date"}</Fact>
              </>}
            </dl>
            {todo.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{todo.map((t) => <Tag key={t} tone="wait">{t}</Tag>)}</p>}
          </div>
          {managed ? <Button size="sm" className="justify-self-start sm:justify-self-end" onClick={() => { switchTo(person.user_id); go("/dashboard"); }}>Open account<ArrowRight /></Button>
            : <Button asChild size="sm" variant="outline" className="justify-self-start sm:justify-self-end"><Link to="/dashboard/contracts">Contracts</Link></Button>}
        </li>
      ))}
    </ul>
  );
}
