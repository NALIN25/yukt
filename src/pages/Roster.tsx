import { UsersRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Empty, Loading, PageHeader, Panel, Segmented, Stat, Stats } from "@/components/app/bits";
import { RosterTable, useRoster, type RosterRow } from "@/components/app/RosterTable";
import { Button } from "@/components/ui/button";
import { compact, inrShort } from "@/lib/format";
import { sum } from "@/lib/stats";

type Sort = "todo" | "followers" | "views" | "income";
const by: Record<Sort, (r: RosterRow) => number> = {
  todo: (r) => r.todo.length, followers: (r) => r.followers, views: (r) => r.managed?.views ?? 0, income: (r) => r.managed?.income ?? 0,
};

export default function Roster() {
  const { rows, loading } = useRoster();
  const [sort, setSort] = useState<Sort>("todo");
  if (loading) return <Loading />;
  const order = (list: RosterRow[]) => [...list].sort((a, b) => by[sort](b) - by[sort](a) || b.followers - a.followers);
  const managed = rows.filter((r) => r.managed);
  const hired = rows.filter((r) => !r.managed);
  const busy = rows.filter((r) => r.todo.length).length;
  return (
    <>
      <PageHeader title="Creators" note="Everyone you manage or pay, with what each one needs from you today.">
        <Button asChild variant="outline"><Link to="/dashboard/discover">Find creators</Link></Button>
      </PageHeader>
      {!rows.length ? (
        <Panel><Empty icon={UsersRound} title="No creators yet" action={<Button asChild><Link to="/dashboard/discover">Find creators</Link></Button>}>When you join someone's team or send a creator an offer, they show up here with their numbers, deadlines and payments.</Empty></Panel>
      ) : (
        <div className="space-y-5">
          <Stats>
            <Stat label="People" value={rows.length}><span className="text-sm text-muted-foreground">{busy ? `${busy} ${busy === 1 ? "needs" : "need"} something today` : "Nobody is waiting for you"}</span></Stat>
            <Stat label="Combined followers" value={sum(rows, (r) => r.followers)} format={compact} />
            {managed.length > 0 && <Stat label="Their views, 30 days" value={sum(managed, (r) => r.managed!.views)} format={compact} />}
            {managed.length > 0 && <Stat label="Their income, 30 days" value={sum(managed, (r) => r.managed!.income)} format={inrShort} />}
            {hired.length > 0 && <Stat label="Still to pay" value={sum(hired, (r) => r.hired!.total - r.hired!.paid)} format={inrShort} />}
          </Stats>
          {managed.length > 0 && <Panel title="Accounts you manage" action={<Segmented label="Sort by" value={sort} onChange={setSort} options={[["todo", "Needs you"], ["views", "Views"], ["income", "Income"], ["followers", "Followers"]]} />}><RosterTable rows={order(managed)} /></Panel>}
          {hired.length > 0 && <Panel title="Creators on contract"><RosterTable rows={order(hired)} /></Panel>}
        </div>
      )}
    </>
  );
}
