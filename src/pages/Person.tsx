import { ExternalLink, FileSignature, MapPin, MessageCircle, Sparkles, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Answer } from "@/components/app/Answer";
import { Empty, Face, Loading, Panel, PlatformIcon, Problem, Tag, useTitle } from "@/components/app/bits";
import { OfferDialog, TeamDialog, useMessage } from "@/components/app/people";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useAi } from "@/lib/ai";
import { cleanUrl, compact, inr, longDate, percent } from "@/lib/format";
import { PLATFORMS, ROLES } from "@/lib/platforms";
import { useList } from "@/lib/store";

export default function Person() {
  const { id } = useParams();
  const { userId, profile: me } = useAuth();
  const people = useList("profiles", { eq: { user_id: id } });
  const { rows: accounts } = useList("social_accounts", { eq: { user_id: id }, order: ["followers", "desc"] });
  const { rows: campaigns } = useList("campaigns", { eq: { brand_id: people.rows[0]?.id, status: "active" } }, !!people.rows[0]);
  const { rows: team } = useList("team_members", { any: [["owner_id", userId!], ["member_id", userId!]] });
  const [dialog, setDialog] = useState<"offer" | "hire" | "manage" | null>(null);
  const { open, busy } = useMessage();
  const ai = useAi();
  const p = people.rows[0];
  useTitle(p?.name || "Profile");
  if (people.loading) return <Loading />;
  if (people.error) return <Problem error={people.error} />;
  if (!p) return <Empty title="This profile does not exist" action={<Button asChild variant="outline"><Link to="/dashboard/discover">Back to Discover</Link></Button>} />;
  const own = p.user_id === userId;
  const website = cleanUrl(p.website || "");
  const shown = accounts.filter((a) => a.platform !== "whatsapp");
  const hired = team.some((t) => t.owner_id === userId && t.member_id === p.user_id);
  const offered = team.some((t) => t.member_id === userId && t.owner_id === p.user_id);
  return (
    <>
      <header className="mb-7 flex flex-wrap items-start gap-5">
        <Face person={p} size={84} />
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold">{p.name}</h1>{p.available && <Tag tone="good">{p.role === "brand" ? "Hiring" : "Open to work"}</Tag>}</div>
          <p className="mt-1 text-lg">{p.headline || ROLES[p.role].name}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
            <span>{ROLES[p.role].name}</span>
            {p.location && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden />{p.location}</span>}
            {website && <a className="inline-flex items-center gap-1 hover:underline" href={website} target="_blank" rel="noreferrer nofollow"><ExternalLink className="h-4 w-4" aria-hidden />{new URL(website).hostname}</a>}
            <span>Joined {longDate(p.created_at)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {own ? <Button asChild variant="outline"><Link to="/dashboard/settings">Edit your profile</Link></Button> : (
            <>
              <Button variant={me!.role === "brand" && p.role === "creator" ? "outline" : "default"} disabled={busy} onClick={() => open(p.user_id)}><MessageCircle />Message</Button>
              {me!.role === "brand" && p.role !== "brand" && <Button onClick={() => setDialog("offer")}><FileSignature />Send an offer</Button>}
              {p.role === "manager" && !hired && <Button variant="outline" onClick={() => setDialog("hire")}><UserPlus />Add to your team</Button>}
              {me!.role === "manager" && p.role !== "manager" && !offered && <Button variant="outline" onClick={() => setDialog("manage")}><UserPlus />Offer to manage</Button>}
            </>
          )}
        </div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Panel title="About">
            <p className="whitespace-pre-line [overflow-wrap:anywhere]">{p.bio || "No introduction yet."}</p>
            <dl className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-3">
              <div><dt className="text-sm text-muted-foreground">{p.role === "brand" ? "Sells" : "Topics"}</dt><dd>{p.niches.join(", ") || "Not given"}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Languages</dt><dd>{p.languages.join(", ") || "Not given"}</dd></div>
              {p.role !== "brand" && <div><dt className="text-sm text-muted-foreground">Work starts from</dt><dd>{p.rate_from ? inr(p.rate_from) : "Ask them"}</dd></div>}
            </dl>
          </Panel>
          {campaigns.length > 0 && <Panel title="Open campaigns"><ul className="-my-2 divide-y">{campaigns.map((c) => <li key={c.id}><Link className="flex items-center justify-between gap-4 rounded-md py-3 hover:text-primary" to={`/dashboard/campaigns/${c.id}`}><span className="font-medium">{c.title}</span><span className="text-sm text-muted-foreground">{inr(c.total_budget)}</span></Link></li>)}</ul></Panel>}
          {!own && (
            <Panel title="Break the ice" action={<Button size="sm" variant="outline" disabled={ai.running} onClick={() => ai.run("pitch", { from: { name: me!.name, role: ROLES[me!.role].name, about: me!.headline, topics: me!.niches }, to: { name: p.name, role: ROLES[p.role].name, about: p.headline, bio: p.bio, topics: p.niches } })}><Sparkles className="text-primary" />Draft a message</Button>}>
              {ai.text || ai.error || ai.running ? <><Answer ai={ai} waiting="Writing" />{ai.text && !ai.running && <Button size="sm" className="mt-3" disabled={busy} onClick={() => open(p.user_id, ai.text)}>Use this message</Button>}</> : <p className="text-muted-foreground">AI reads both profiles and writes a short first message. You can change it before you send it.</p>}
            </Panel>
          )}
        </div>
        <Panel title="Platforms">
          {shown.length ? (
            <ul className="-my-3 divide-y">
              {shown.map((a) => (
                <li key={a.id} className="flex items-start gap-3 py-3.5">
                  <PlatformIcon id={a.platform} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{a.url ? <a className="hover:underline" href={a.url} target="_blank" rel="noreferrer nofollow">{a.handle}</a> : a.handle}</p>
                    <p className="text-sm text-muted-foreground">{compact(a.followers)} {PLATFORMS[a.platform].followers}{a.avg_views ? `, ${compact(a.avg_views)} average views` : ""}{a.engagement_rate ? `, ${percent(a.engagement_rate)} engagement` : ""}</p>
                  </div>
                  <Tag tone={a.source === "api" ? "good" : "neutral"}>{a.source === "api" ? "Verified" : "Self-reported"}</Tag>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted-foreground">No accounts added yet.</p>}
          {shown.length > 0 && <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">Verified numbers come straight from the platform.</p>}
        </Panel>
      </div>
      {dialog === "offer" && <OfferDialog person={p} open onClose={() => setDialog(null)} />}
      {(dialog === "hire" || dialog === "manage") && <TeamDialog person={p} mode={dialog === "hire" ? "hire" : "offer"} open onClose={() => setDialog(null)} />}
    </>
  );
}
