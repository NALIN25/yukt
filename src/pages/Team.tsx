import { Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Empty, Face, Loading, PageHeader, Panel, Tag } from "@/components/app/bits";
import { useMessage } from "@/components/app/people";
import { Button } from "@/components/ui/button";
import { useAuth, useWorkspace } from "@/contexts/AuthContext";
import { ROLES, TEAM_ROLES } from "@/lib/platforms";
import { store, useAction, useList } from "@/lib/store";
import type { Profile, TeamMember } from "@/lib/types";

function Row({ t, person }: { t: TeamMember; person?: Profile }) {
  const { userId } = useAuth();
  const { switchTo } = useWorkspace();
  const { run, busy } = useAction();
  const { open } = useMessage();
  const owner = t.owner_id === userId;
  const asked = t.status === "invited" && t.initiated_by !== userId;
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 py-4">
      <Face person={person} size={44} />
      <div className="min-w-0 flex-1 basis-52">
        <p className="flex flex-wrap items-center gap-2 font-medium">{person ? <Link className="rounded hover:underline" to={`/dashboard/people/${person.user_id}`}>{person.name}</Link> : "Member"}<Tag tone="brand">{TEAM_ROLES[t.role].name}</Tag>{t.status === "invited" && !asked && <Tag tone="wait">Waiting for an answer</Tag>}</p>
        <p className="text-sm text-muted-foreground">{asked ? (owner ? "Offers to work on your accounts" : "Wants you on their team") : person?.headline || (person && ROLES[person.role].name)}. {TEAM_ROLES[t.role].blurb}.</p>
        {t.note && <p className="mt-2 rounded-md bg-muted px-3 py-2 text-sm">{t.note}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {asked && <Button size="sm" disabled={busy} onClick={() => run(() => store().call("accept_team_invite", { invite_id: t.id }), "You are now working together")}>Accept</Button>}
        {t.status === "active" && !owner && <Button size="sm" onClick={() => switchTo(t.owner_id)}>Work on their accounts</Button>}
        <Button size="sm" variant="ghost" onClick={() => person && open(person.user_id)}>Message</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => store().remove("team_members", t.id), asked ? "Declined" : "Removed")}>{asked ? "Decline" : t.status === "invited" ? "Withdraw" : owner ? "Remove" : "Leave"}</Button>
      </div>
    </li>
  );
}

export default function Team() {
  const { userId } = useAuth();
  const { rows, loading } = useList("team_members", { any: [["owner_id", userId!], ["member_id", userId!]], order: ["created_at", "asc"] });
  const { rows: people } = useList("profiles", { in: ["user_id", [...new Set(rows.flatMap((t) => [t.owner_id, t.member_id]))].filter((x) => x !== userId)] });
  if (loading) return <Loading />;
  const asked = rows.filter((t) => t.status === "invited" && t.initiated_by !== userId);
  const rest = rows.filter((t) => !asked.includes(t));
  const list = (title: string, items: TeamMember[]) => items.length > 0 && <Panel title={title}><ul className="-my-4 divide-y">{items.map((t) => <Row key={t.id} t={t} person={people.find((p) => p.user_id === (t.owner_id === userId ? t.member_id : t.owner_id))} />)}</ul></Panel>;
  return (
    <>
      <PageHeader title="Team" note="Hire someone to run your accounts, or run them for others. Each person only gets the access their role needs."><Button asChild><Link to="/dashboard/discover">Find people</Link></Button></PageHeader>
      <div className="space-y-5">
        {list("Waiting for your answer", asked)}
        {list("Working for you", rest.filter((t) => t.owner_id === userId))}
        {list("People you work for", rest.filter((t) => t.member_id === userId))}
        {!rows.length && <Panel><Empty icon={Users} title="It is just you for now" action={<Button asChild variant="outline"><Link to="/dashboard/discover">Browse managers</Link></Button>}>Open a manager's profile and add them to your team, or offer your own help to a creator or brand.</Empty></Panel>}
        <Panel title="What each role can do"><dl className="grid gap-5 sm:grid-cols-3">{Object.values(TEAM_ROLES).map((r) => <div key={r.name}><dt className="font-medium">{r.name}</dt><dd className="text-muted-foreground">{r.blurb}</dd></div>)}</dl><p className="mt-5 border-t pt-4 text-sm text-muted-foreground">Nobody on your team can read your messages, payment details or passwords.</p></Panel>
      </div>
    </>
  );
}
