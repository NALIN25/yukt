import type { DemoRole, ListOptions, Store } from "./store";
import type {
  Application, Campaign, CampaignCreator, ContentItem, ContentKind, Contract, Conversation, Message, Milestone, Notification, PlatformId, Profile,
  RevenueEntry, RevenueKind, Role, SocialAccount, TableName, Tables, TeamMember,
} from "./types";

/** Made-up people and numbers for the "Try the demo" button. Nothing here reaches the database. */
const at = (days: number, hour = 19) => {
  const d = new Date(Date.now() + days * 86_400_000);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const dayOnly = (days: number) => at(days).slice(0, 10);
let seq = 0;
const id = () => `demo-${++seq}`;

const person = (key: string, name: string, role: Role, headline: string, niches: string[], location: string, rate: number | null, bio = ""): Profile => ({
  id: `p-${key}`, user_id: key, name, role, headline, niches, location, bio, rate_from: rate, avatar_url: null, website: null,
  languages: ["Hindi", "English"], available: true, onboarded: true, created_at: at(-200),
});
const account = (user_id: string, platform: PlatformId, handle: string, followers: number, rate: number, views: number, synced = false): SocialAccount => ({
  id: `${user_id}-${platform}`, user_id, platform, handle, url: null, followers, engagement_rate: rate, avg_views: views,
  source: synced ? "api" : "manual", sync_error: null, last_synced_at: synced ? at(0, 6) : null, created_at: at(-180),
});

function seed(): Tables2 {
  const me = "aarohi";
  const posts: [string, PlatformId, ContentKind, number, number, number, number?][] = [
    ["Monsoon skin routine under ₹500", "instagram", "reel", -3, 84200, 8.1],
    ["I tried five sunscreens for a week", "youtube", "video", -6, 61800, 6.2, 5400],
    ["Dupatta drapes in 30 seconds", "instagram", "reel", -10, 142500, 9.4],
    ["Sensitive skin mistakes I made", "youtube", "short", -13, 38900, 5.1, 610],
    ["Get ready with me: Pune wedding", "instagram", "reel", -17, 97300, 8.8],
    ["Reading your skin care questions", "facebook", "video", -20, 12400, 3.2],
    ["What dermatologists told me about actives", "youtube", "video", -26, 72100, 6.9, 6900],
    ["Bridal kit for beginners", "instagram", "post", -31, 21800, 4.1],
    ["Three-product morning routine", "instagram", "reel", -38, 68400, 7.7],
    ["Budget brushes, tested honestly", "youtube", "short", -44, 29500, 4.9, 420],
    ["Festive look in ten minutes", "instagram", "reel", -52, 118900, 9.1],
    ["Diwali haul under ₹2,000", "youtube", "video", -58, 54600, 6.0, 5100],
    ["Hair oiling, the way my nani does it", "instagram", "reel", -66, 156300, 10.2],
    ["Studio tour", "facebook", "post", -75, 6100, 2.4],
    ["Undertones explained", "youtube", "video", -83, 47800, 6.4, 4300],
  ];
  const content: ContentItem[] = posts.map(([title, platform, kind, d, views, rate, revenue]) => {
    const total = Math.round((views * rate) / 100);
    return {
      id: id(), user_id: me, account_id: `${me}-${platform}`, platform, kind, title, caption: null, url: null, thumbnail_url: null,
      status: "published", scheduled_for: null, published_at: at(d, d % 2 ? 19 : 10), views, likes: Math.round(total * 0.78),
      comments: Math.round(total * 0.07), shares: Math.round(total * 0.08), saves: Math.round(total * 0.07),
      watch_minutes: platform === "youtube" ? Math.round(views * (kind === "short" ? 0.4 : 3.1)) : null, revenue: revenue ?? null,
      source: "api", created_at: at(d),
    };
  });
  const plan = (title: string, platform: PlatformId, kind: ContentKind, status: ContentItem["status"], when: number | null): ContentItem => ({
    ...content[0], id: id(), title, platform, kind, status, scheduled_for: when === null ? null : at(when), published_at: null, account_id: null,
    views: 0, likes: 0, comments: 0, shares: 0, saves: 0, watch_minutes: null, revenue: null, source: "manual",
  });
  content.push(
    plan("Winter barrier repair, step by step", "instagram", "reel", "scheduled", 1),
    plan("Kumkumadi oil: three-week check-in", "youtube", "video", "scheduled", 4),
    plan("Saanjh sunscreen script", "instagram", "reel", "draft", 6),
    plan("Lohri look with one palette", "instagram", "reel", "draft", null),
    plan("Ask my mother about skin care", "youtube", "short", "idea", null),
    plan("Drugstore vs luxury blush", "instagram", "reel", "idea", null),
  );

  // The other creators Zoya looks after, so the manager demo has more than one person to run.
  const others: [string, PlatformId, ContentKind, [string, number, number, number][]][] = [
    ["tara", "instagram", "reel", [["Five squats that fix your form", -2, 71200, 9.6], ["No-gym back workout", -7, 48300, 8.8], ["What I eat on leg day", -12, 39100, 7.9], ["Beginner mistakes at the bar", -19, 55400, 9.2], ["Ten-minute mobility", -33, 42800, 8.1], ["Protein on ₹100 a day", -41, 66900, 9.9]]],
    ["kabir", "instagram", "reel", [["Kochi's midnight porotta", -4, 118400, 7.4], ["Three stalls, one lane, Fort Kochi", -11, 96200, 6.9], ["The ₹40 lunch everyone queues for", -21, 184300, 8.6], ["Madurai jigarthanda, twice", -37, 141000, 7.7], ["Filter coffee crawl", -49, 88700, 6.5]]],
  ];
  for (const [who, platform, kind, list] of others) for (const [title, d, views, rate] of list) {
    const total = Math.round((views * rate) / 100);
    content.push({ ...content[0], id: id(), user_id: who, account_id: `${who}-${platform}`, platform, kind, title, published_at: at(d), views, likes: Math.round(total * 0.8), comments: Math.round(total * 0.06), shares: Math.round(total * 0.08), saves: Math.round(total * 0.06), watch_minutes: null, revenue: null, created_at: at(d) });
  }
  content.push({ ...plan("Deadlift setup in 20 seconds", "instagram", "reel", "scheduled", 2), user_id: "tara" });

  const profiles = [
    person(me, "Aarohi Kulkarni", "creator", "Honest beauty for Indian skin", ["Beauty", "Lifestyle"], "Pune", 25000, "I test products for at least two weeks before I talk about them. Reels, Shorts and long reviews."),
    person("saanjh", "Saanjh Skincare", "brand", "Gentle skin care made in Jaipur", ["Beauty"], "Jaipur", null, "Small-batch skin care for sensitive skin. We work with creators who test before they post."),
    person("kabir", "Kabir Menon", "creator", "Street food, one city at a time", ["Food", "Travel"], "Kochi", 30000, "I walk, I eat, I film."),
    person("zoya", "Zoya Siddiqui", "manager", "Growth and brand deals for beauty creators", ["Beauty", "Fashion"], "Mumbai", 18000, "I plan calendars, edit briefs and chase payments so you can film."),
    person("ishaan", "Ishaan Bora", "creator", "Budget tech in plain Hindi", ["Tech", "Education"], "Guwahati", 40000, "Phones under ₹20,000, tested for a month."),
    person("tara", "Tara Wadhwa", "creator", "Strength training for beginners", ["Fitness"], "Delhi", 22000, "No gym needed. Short workouts and long explainers."),
    person("kettle", "Kettle & Clove", "brand", "Masala chai blends", ["Food", "Lifestyle"], "Siliguri", null, "Loose-leaf chai from small gardens."),
    person("rehan", "Rehan Pinto", "manager", "Short video editor and analyst", ["Comedy", "Food"], "Goa", 15000, "Fast cuts, clean captions, weekly reports."),
  ];
  const social = [
    account(me, "instagram", "@aarohi.k", 128400, 8.4, 91000, true), account(me, "youtube", "@aarohikulkarni", 74600, 6.1, 52000, true),
    account(me, "facebook", "Aarohi Kulkarni", 21300, 2.9, 9200, true), account(me, "whatsapp", "+91 00000 00000", 640, 0, 0),
    account("saanjh", "instagram", "@saanjhskin", 41200, 3.4, 12000), account("saanjh", "facebook", "Saanjh Skincare", 18800, 1.9, 4000),
    account("kabir", "instagram", "@kabireats", 212000, 7.2, 130000), account("kabir", "youtube", "@kabireats", 96000, 5.8, 61000),
    account("ishaan", "youtube", "@ishaanexplains", 318000, 6.6, 148000), account("tara", "instagram", "@tarastrong", 87500, 9.1, 58000),
    account("zoya", "linkedin", "zoyasiddiqui", 9400, 3.1, 2100), account("kettle", "instagram", "@kettleandclove", 15600, 4.2, 5200), account("rehan", "instagram", "@rehancuts", 12300, 6.0, 7800),
  ];
  const growth = { instagram: 128400, youtube: 74600, facebook: 21300 } as Record<string, number>;
  const snapshots = Object.entries(growth).flatMap(([p, end]) =>
    Array.from({ length: 13 }, (_, i) => ({ account_id: `${me}-${p}`, user_id: me, day: dayOnly((i - 12) * 7), followers: Math.round(end * (1 - (12 - i) * 0.012 - (i % 3) * 0.002)) })));

  const money = (kind: RevenueKind, amount: number, d: number, note: string, platform: PlatformId | null = null, source: RevenueEntry["source"] = "manual"): RevenueEntry =>
    ({ id: id(), user_id: me, kind, amount, received_on: dayOnly(d), note, platform, source });
  const revenue: RevenueEntry[] = [
    { ...money("brand_deal", 34000, -9, "Protein bar reels"), user_id: "tara" }, { ...money("brand_deal", 52000, -16, "Cookware series"), user_id: "kabir" }, { ...money("ads", 21800, -8, "Ad revenue (estimated)", "youtube"), user_id: "kabir" },
    money("ads", 14200, -8, "Ad revenue (estimated)", "youtube", "api"), money("ads", 16900, -38, "Ad revenue (estimated)", "youtube", "api"),
    money("ads", 13100, -68, "Ad revenue (estimated)", "youtube", "api"), money("ads", 11800, -99, "Ad revenue (estimated)", "youtube", "api"), money("ads", 9700, -129, "Ad revenue (estimated)", "youtube", "api"),
    money("brand_deal", 13500, -12, "Winter glow series: Script approved", null, "contract"), money("brand_deal", 48000, -41, "Festive look campaign"),
    money("brand_deal", 32000, -72, "Haircare review"), money("brand_deal", 26000, -131, "Launch reel"),
    money("affiliate", 6400, -15, "Affiliate links", "instagram"), money("affiliate", 5100, -47, "Affiliate links", "instagram"), money("products", 8900, -103, "Routine guide PDF"),
  ];

  const campaign = (cid: string, brand: string, title: string, niche: string, budget: number, deadline: number, format: string, description: string): Campaign => ({
    id: cid, brand_id: `p-${brand}`, title, niche, total_budget: budget, status: "active", deadline: at(deadline), content_format: format, description,
    guidelines: "Use the product for at least ten days first.\nSay it is a paid partnership.\nNo medical claims.", created_at: at(-14),
  });
  const campaigns = [
    campaign("c-winter", "saanjh", "Winter glow series", "Beauty", 180000, 18, "Instagram Reel", "Three honest reels about dry-season skin. We care about real texture and real light."),
    campaign("c-sun", "saanjh", "Sunscreen for commuters", "Beauty", 120000, 32, "YouTube Short", "Show how the sunscreen holds up on a two-wheeler commute."),
    campaign("c-chai", "kettle", "Chai at 4 PM", "Food", 90000, 24, "Instagram Reel", "Your real evening chai, your real kitchen."),
  ];
  const pipeline: CampaignCreator[] = [
    { id: id(), campaign_id: "c-winter", creator_id: `p-${me}`, stage: "review", payout: 45000, joined_at: at(-12) },
    { id: id(), campaign_id: "c-winter", creator_id: "p-tara", stage: "scripting", payout: 30000, joined_at: at(-5) },
  ];
  const applications: Application[] = [
    { id: id(), campaign_id: "c-sun", creator_id: "p-kabir", pitch: "I ride to every shoot in Kochi heat. I can show the sunscreen at 8 AM and again at 2 PM, no cuts.", rate: 28000, status: "pending", created_at: at(-1) },
    { id: id(), campaign_id: "c-sun", creator_id: "p-ishaan", pitch: "My audience asks for tests, not adverts. I would do a one-week commute log.", rate: 35000, status: "pending", created_at: at(-2) },
  ];
  const contracts: Contract[] = [
    { id: "k-winter", brand_id: "saanjh", creator_id: me, campaign_id: "c-winter", title: "Winter glow series", total_amount: 45000, status: "active", guidelines: campaigns[0].guidelines, deadline: at(18), created_at: at(-13) },
    { id: "k-serum", brand_id: "saanjh", creator_id: me, campaign_id: null, title: "Night serum review", total_amount: 38000, status: "draft", guidelines: "One long review and one Short.", deadline: at(30), created_at: at(-1) },
  ];
  const milestone = (contract_id: string, title: string, percentage: number, amount: number, status: Milestone["status"], order: number): Milestone => ({
    id: id(), contract_id, title, percentage, amount, status, submission_url: status === "in_review" ? "https://example.com/winter-glow-cut" : null, feedback: null, paid_at: status === "paid" ? at(-12) : null, created_at: at(-13, 10 + order),
  });
  const milestones = [
    milestone("k-winter", "Script approved", 30, 13500, "paid", 0), milestone("k-winter", "Content live", 70, 31500, "in_review", 1),
    milestone("k-serum", "Script approved", 30, 11400, "pending", 0), milestone("k-serum", "Content live", 70, 26600, "pending", 1),
  ];
  const team: TeamMember[] = [
    { id: id(), owner_id: me, member_id: "zoya", role: "manager", status: "active", initiated_by: me, note: null, created_at: at(-60) },
    { id: id(), owner_id: me, member_id: "rehan", role: "editor", status: "invited", initiated_by: "rehan", note: "I can cut your long videos into Shorts. Two free samples to start.", created_at: at(-1) },
    { id: id(), owner_id: "tara", member_id: "zoya", role: "manager", status: "active", initiated_by: "zoya", note: null, created_at: at(-40) },
    { id: id(), owner_id: "kabir", member_id: "zoya", role: "analyst", status: "active", initiated_by: "kabir", note: null, created_at: at(-25) },
    { id: id(), owner_id: "saanjh", member_id: "zoya", role: "analyst", status: "invited", initiated_by: "saanjh", note: null, created_at: at(-2) },
  ];
  const conversations: Conversation[] = [
    { id: "t-saanjh", user_a: me, user_b: "saanjh", last_message: "The texture shot at 0:12 is exactly what we wanted. One small note on the caption.", last_message_at: at(0, 9) },
    { id: "t-zoya", user_a: me, user_b: "zoya", last_message: "Shared next week's calendar. Two reels, one long video.", last_message_at: at(-1) },
  ];
  const say = (conversation_id: string, sender_id: string, body: string, d: number, hour: number, read = true): Message => ({ id: id(), conversation_id, sender_id, body, read_at: read ? at(d, hour) : null, created_at: at(d, hour) });
  const messages = [
    say("t-saanjh", me, "Sent the second cut. I kept the window light, no filter.", -1, 17), say("t-saanjh", "saanjh", conversations[0].last_message!, 0, 9, false),
    say("t-zoya", me, "Can we move the kumkumadi video to the weekend?", -1, 15), say("t-zoya", "zoya", conversations[1].last_message!, -1, 19),
  ];
  const note = (recipient_id: string, type: string, message: string, d: number, read = false): Notification => ({ id: id(), recipient_id, type, message, read_at: read ? at(d) : null, created_at: at(d, 9) });
  const notifications = [
    note(me, "contract_offer", 'New contract offer: "Night serum review". Review and accept to start.', -1), note(me, "team_invite", "Rehan Pinto offers to work on your accounts as editor.", -1),
    note(me, "milestone_paid", '₹13500 for "Script approved" was marked as paid. Check your account.', -12, true),
    note("saanjh", "milestone_in_review", '"Content live" on "Winter glow series" is ready for your review.', -1), note("saanjh", "application", 'Kabir Menon applied to "Sunscreen for commuters".', -1),
  ];
  return {
    profiles, social_accounts: social, account_snapshots: snapshots, content_items: content, revenue_entries: revenue, campaigns, campaign_creators: pipeline,
    campaign_applications: applications, contracts, milestones, team_members: team, conversations, messages, notifications,
    automation_settings: [], private_details: [{ user_id: me, upi_id: "demo@upi", gstin: null, phone: null }],
  };
}

type Tables2 = { [T in TableName]: Tables[T][] };
let db: Tables2 | null = null;
let me = "aarohi";
export const demoUser: Record<DemoRole, string> = { creator: "aarohi", brand: "saanjh", manager: "zoya" };
export function startDemo(role: DemoRole) {
  db = seed();
  me = demoUser[role];
}
type Row = Record<string, unknown>;
const rows = (t: TableName) => {
  if (!db) startDemo((sessionStorage.getItem("yukt-demo") as DemoRole) || "creator");
  return db![t] as unknown as Row[];
};
const find = <T extends TableName>(t: T, key: string) => rows(t).find((r) => r.id === key) as unknown as Tables[T];
const now = () => new Date().toISOString();
const notify = (recipient_id: string, type: string, message: string) => rows("notifications").push({ id: id(), recipient_id, type, message, read_at: null, created_at: now() });

function newContract(creator: string, title: string, amount: number, terms: string | null, due: string | null, upfront: number, campaign: string | null) {
  const cid = id();
  const first = Math.round((amount * upfront) / 100);
  rows("contracts").push({ id: cid, brand_id: me, creator_id: creator, campaign_id: campaign, title, total_amount: amount, status: "draft", guidelines: terms, deadline: due, created_at: now() });
  const add = (t: string, percentage: number, a: number, order: number) =>
    rows("milestones").push({ id: id(), contract_id: cid, title: t, percentage, amount: a, status: "pending", submission_url: null, feedback: null, paid_at: null, created_at: new Date(Date.now() + order).toISOString() });
  if (upfront) add("Script approved", upfront, first, 0);
  add("Content live", 100 - upfront, amount - first, 1);
}

/** The same steps the database functions take, for the demo. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const functions: Record<string, (a: any) => unknown> = {
  start_conversation({ other }) {
    const [user_a, user_b] = [me, other].sort();
    const found = rows("conversations").find((c) => c.user_a === user_a && c.user_b === user_b);
    if (found) return found.id;
    const cid = id();
    rows("conversations").push({ id: cid, user_a, user_b, last_message: null, last_message_at: now() });
    return cid;
  },
  mark_conversation_read({ conversation }) {
    for (const m of rows("messages")) if (m.conversation_id === conversation && m.sender_id !== me && !m.read_at) m.read_at = now();
  },
  accept_team_invite: ({ invite_id }) => void (find("team_members", invite_id).status = "active"),
  create_contract: ({ creator, title, amount, terms, due, upfront }) => newContract(creator, title, amount, terms, due, upfront, null),
  respond_contract: ({ contract, accept }) => void (find("contracts", contract).status = accept ? "active" : "cancelled"),
  decide_application({ application, accept }) {
    const a = find("campaign_applications", application);
    a.status = accept ? "accepted" : "declined";
    if (!accept) return;
    const c = find("campaigns", a.campaign_id);
    rows("campaign_creators").push({ id: id(), campaign_id: c.id, creator_id: a.creator_id, stage: "scripting", payout: a.rate, joined_at: now() });
    newContract(find("profiles", a.creator_id).user_id, c.title, a.rate, c.guidelines, c.deadline, 30, c.id);
  },
  update_milestone({ milestone, action, link, comment }) {
    const m = find("milestones", milestone);
    const c = find("contracts", m.contract_id);
    if (action === "submit") Object.assign(m, { status: "in_review", submission_url: link, feedback: null });
    if (action === "request_changes") Object.assign(m, { status: "pending", feedback: comment });
    if (action === "approve") m.status = "approved";
    if (action === "mark_paid") {
      Object.assign(m, { status: "paid", paid_at: now() });
      rows("revenue_entries").push({ id: id(), user_id: c.creator_id, kind: "brand_deal", platform: null, amount: m.amount, received_on: now().slice(0, 10), note: `${c.title}: ${m.title}`, source: "contract" });
      if (rows("milestones").every((x) => x.contract_id !== c.id || x.status === "paid")) c.status = "completed";
    }
    notify(action === "submit" ? c.brand_id : c.creator_id, "milestone", `"${m.title}" on "${c.title}" was updated.`);
  },
};

const defaults: Partial<Record<TableName, () => Row>> = {
  social_accounts: () => ({ source: "manual", sync_error: null, last_synced_at: null, avg_views: null, engagement_rate: null, url: null }),
  content_items: () => ({ source: "manual", views: 0, likes: 0, comments: 0, shares: 0, saves: 0, watch_minutes: null, revenue: null, thumbnail_url: null, account_id: null }),
  revenue_entries: () => ({ source: "manual" }),
  campaign_applications: () => ({ status: "pending" }),
  team_members: () => ({ status: "invited" }),
};

export const demo: Store = {
  async list(table, o: ListOptions = {}) {
    let out = rows(table).filter(
      (r) =>
        Object.entries(o.eq || {}).every(([k, v]) => r[k] === v) &&
        (!o.in || o.in[1].includes(r[o.in[0]] as string)) &&
        (o.has || []).every(([k, v]) => (r[k] as string[]).includes(v)) &&
        (!o.search?.[1].trim() || o.search[0].some((k) => String(r[k] ?? "").toLowerCase().includes(o.search![1].trim().toLowerCase()))) &&
        (!o.max || (r[o.max[0]] !== null && Number(r[o.max[0]]) <= o.max[1])) &&
        (!o.any || o.any.some(([k, v]) => r[k] === v)),
    );
    if (o.order) {
      const [k, dir] = o.order;
      out = [...out].sort((a, b) => (a[k] === b[k] ? 0 : (a[k] ?? "") > (b[k] ?? "") ? 1 : -1) * (dir === "asc" ? 1 : -1));
    }
    return out.slice(0, o.limit ?? 500).map((r) => ({ ...r })) as never;
  },
  async insert(table, row) {
    rows(table).push({ id: id(), created_at: now(), ...defaults[table]?.(), ...row });
    if (table === "messages") {
      const m = row as unknown as Message;
      Object.assign(find("conversations", m.conversation_id), { last_message: m.body, last_message_at: now() });
    }
  },
  async upsert(table, row, key) {
    const r = row as Row;
    const found = rows(table).find((x) => x[key] === r[key]);
    if (found) Object.assign(found, r);
    else rows(table).push(r);
  },
  async update(table, match, patch) {
    for (const r of rows(table)) if (Object.entries(match).every(([k, v]) => r[k] === v)) Object.assign(r, patch);
  },
  async remove(table, key) {
    const all = rows(table);
    all.splice(all.findIndex((r) => r.id === key), 1);
  },
  async call(fn, args) {
    return functions[fn]?.(args) as never;
  },
};
