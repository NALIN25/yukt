import type { Act } from "./ai";
import { forInput } from "./format";
import { KINDS, PLATFORMS, REVENUE } from "./platforms";
import { store } from "./store";
import type { ContentKind, PlatformId, Profile, RevenueKind } from "./types";

export interface PlannedPost { title: string; platform: PlatformId; kind: ContentKind; date: string; caption: string }
export type Proposal =
  | { type: "posts"; posts: PlannedPost[] }
  | { type: "income"; amount: number; kind: RevenueKind; date: string; note: string }
  | { type: "campaign"; title: string; description: string; budget: number; deadline: string; guidelines: string };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");
const today = () => forInput(new Date().toISOString());
export const inDays = (n: number) => forInput(new Date(Date.now() + n * 86_400_000).toISOString());

/** Turns what the assistant prepared into something safe to show and save. Null when it makes no sense. */
export function read({ name, input }: Act): Proposal | null {
  if (name === "add_posts" && Array.isArray(input.posts)) {
    const posts = input.posts.slice(0, 14).map((p): PlannedPost => ({
      title: text(p?.title, 200), platform: p?.platform in PLATFORMS ? p.platform : "instagram", kind: p?.kind in KINDS ? p.kind : "post",
      date: date(p?.date) >= today() ? p.date : inDays(1), caption: text(p?.caption, 5000),
    })).filter((p) => p.title);
    return posts.length ? { type: "posts", posts } : null;
  }
  if (name === "log_income" && Number(input.amount) > 0)
    return { type: "income", amount: Math.round(Number(input.amount)), kind: String(input.kind) in REVENUE ? (input.kind as RevenueKind) : "other", date: date(input.date) || today(), note: text(input.note, 200) };
  if (name === "draft_campaign" && text(input.title, 120))
    return { type: "campaign", title: text(input.title, 120), description: text(input.description, 2000), budget: Math.max(0, Math.round(Number(input.total_budget) || 0)), deadline: date(input.deadline), guidelines: text(input.guidelines, 4000) };
  return null;
}

/** Planned posts go in at 7 in the evening. The time can be changed on the calendar. */
export const addPost = (ownerId: string, p: PlannedPost) =>
  store().insert("content_items", { user_id: ownerId, title: p.title, platform: p.platform, kind: p.kind, status: "scheduled", scheduled_for: new Date(`${p.date}T19:00`).toISOString(), caption: p.caption || null });

export async function save(p: Proposal, ownerId: string, owner: Profile) {
  if (p.type === "posts") for (const post of p.posts) await addPost(ownerId, post);
  else if (p.type === "income") await store().insert("revenue_entries", { user_id: ownerId, amount: p.amount, kind: p.kind, received_on: p.date, note: p.note || null });
  else await store().insert("campaigns", { brand_id: owner.id, title: p.title, description: p.description || null, total_budget: p.budget, deadline: p.deadline ? new Date(`${p.deadline}T23:59`).toISOString() : null, guidelines: p.guidelines || null, status: "draft" });
}
