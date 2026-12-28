import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Empty, Loading, PageHeader, Problem, Segmented } from "@/components/app/bits";
import { PersonCard } from "@/components/app/people";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { LANGUAGES, NICHES, platformIds, PLATFORMS } from "@/lib/platforms";
import { sum } from "@/lib/stats";
import { useList } from "@/lib/store";
import type { Role, SocialAccount } from "@/lib/types";

const PAGE = 100;
const blank = { text: "", niche: "", language: "", platform: "", reach: "0", budget: "" };

export default function Discover() {
  const { userId, profile } = useAuth();
  const [role, setRole] = useState<Role>(profile!.role === "brand" ? "creator" : profile!.role === "manager" ? "creator" : "brand");
  const [f, setF] = useState(blank);
  const text = useDeferredValue(f.text);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const people = useList("profiles", {
    eq: { role, onboarded: true }, search: [["name", "headline", "location"], text], order: ["created_at", "desc"], limit: PAGE,
    has: [...(f.niche ? [["niches", f.niche] as [string, string]] : []), ...(f.language ? [["languages", f.language] as [string, string]] : [])],
    ...(f.budget && role !== "brand" ? { max: ["rate_from", Number(f.budget)] as [string, number] } : {}),
  });
  const others = people.rows.filter((p) => p.user_id !== userId);
  const { rows: accounts } = useList("social_accounts", { in: ["user_id", others.map((p) => p.user_id)], limit: 1000 });
  const byUser = useMemo(() => {
    const m = new Map<string, SocialAccount[]>();
    for (const a of accounts) if (a.platform !== "whatsapp") m.set(a.user_id, [...(m.get(a.user_id) || []), a]);
    return m;
  }, [accounts]);
  const shown = others.filter((p) => {
    const own = byUser.get(p.user_id) || [];
    return (!f.platform || own.some((a) => a.platform === f.platform)) && sum(own, (a) => a.followers) >= Number(f.reach);
  });
  const filtered = JSON.stringify(f) !== JSON.stringify(blank);
  return (
    <>
      <PageHeader title="Discover" note="Find people to work with, see their reach and rates, and message them directly." />
      <div className="mb-6 space-y-3">
        <Segmented label="Who to find" value={role} onChange={setRole} options={[["creator", "Creators"], ["brand", "Brands"], ["manager", "Managers"]]} />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-[2fr_repeat(5,1fr)]">
          <div className="relative col-span-2 md:col-span-3 xl:col-span-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden /><Input aria-label="Search by name, headline or city" className="bg-card pl-9" placeholder="Name, headline or city" value={f.text} onChange={set("text")} /></div>
          <select aria-label="Topic" className="native-select" value={f.niche} onChange={set("niche")}><option value="">Any topic</option>{NICHES.map((n) => <option key={n}>{n}</option>)}</select>
          <select aria-label="Language" className="native-select" value={f.language} onChange={set("language")}><option value="">Any language</option>{LANGUAGES.map((n) => <option key={n}>{n}</option>)}</select>
          <select aria-label="Platform" className="native-select" value={f.platform} onChange={set("platform")}><option value="">Any platform</option>{platformIds.filter((p) => p !== "whatsapp" && p !== "other").map((p) => <option key={p} value={p}>{PLATFORMS[p].name}</option>)}</select>
          <select aria-label="Reach" className="native-select" value={f.reach} onChange={set("reach")}><option value="0">Any reach</option><option value="10000">10K or more</option><option value="50000">50K or more</option><option value="100000">1L or more</option><option value="1000000">10L or more</option></select>
          {role !== "brand" && <select aria-label="Budget" className="native-select" value={f.budget} onChange={set("budget")}><option value="">Any rate</option><option value="10000">Up to ₹10,000</option><option value="25000">Up to ₹25,000</option><option value="50000">Up to ₹50,000</option><option value="100000">Up to ₹1,00,000</option></select>}
        </div>
      </div>
      {people.loading ? <Loading /> : people.error ? <Problem error={people.error} /> : shown.length ? (
        <>
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">{shown.length} {shown.length === 1 ? "person" : "people"}{people.rows.length === PAGE && ", newest first. Add a filter to see others."}</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{shown.map((p) => <PersonCard key={p.id} person={p} accounts={byUser.get(p.user_id) || []} />)}</div>
        </>
      ) : (
        <div className="panel"><Empty icon={Search} title={filtered ? "Nobody matches these filters" : "Nobody has joined here yet"} action={filtered && <Button variant="outline" onClick={() => setF(blank)}>Clear the filters</Button>}>{filtered ? "Try a wider reach or another topic." : "People appear here as soon as they finish their profile."}</Empty></div>
      )}
    </>
  );
}
