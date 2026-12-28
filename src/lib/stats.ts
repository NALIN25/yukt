import type { ContentItem, RevenueEntry, Snapshot } from "./types";

const DAY = 86_400_000;
export const interactions = (c: ContentItem) => c.likes + c.comments + c.shares + c.saves;
/** Interactions as a share of views. Posts without a view count are left out. */
export function engagement(items: ContentItem[]): number | null {
  const seen = items.filter((c) => c.views > 0);
  const views = seen.reduce((s, c) => s + c.views, 0);
  return views ? (100 * seen.reduce((s, c) => s + interactions(c), 0)) / views : null;
}
export const sum = <T>(rows: T[], pick: (r: T) => number | null | undefined) => rows.reduce((s, r) => s + (Number(pick(r)) || 0), 0);
/** Percent change, or null when there is nothing fair to compare with. */
export const change = (now: number, before: number) => (before > 0 ? (100 * (now - before)) / before : null);

export function inWindow<T>(rows: T[], date: (r: T) => string | null, days: number, offset = 0, now = Date.now()): T[] {
  const end = now - offset * DAY;
  return rows.filter((r) => {
    const d = date(r);
    if (!d) return false;
    const t = Date.parse(d);
    return t <= end && t > end - days * DAY;
  });
}

/** Even buckets across the window, oldest first, so quiet weeks show as zero. */
export function buckets<T>(rows: T[], date: (r: T) => string | null, value: (r: T) => number, days: number, now = Date.now()) {
  const count = days <= 31 ? 5 : days <= 92 ? 13 : 12;
  const size = (days * DAY) / count;
  const start = now - days * DAY;
  const out = Array.from({ length: count }, (_, i) => ({ start: new Date(start + i * size), end: new Date(start + (i + 1) * size), value: 0 }));
  for (const r of rows) {
    const d = date(r);
    if (!d) continue;
    const i = Math.floor((Date.parse(d) - start) / size);
    if (i >= 0 && i < count) out[i].value += value(r);
  }
  return out;
}

/** Calendar months, oldest first, including empty ones. */
export function byMonth(rows: RevenueEntry[], months: number, now = new Date()) {
  const out = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("en-IN", { month: "short" }), value: 0 };
  });
  for (const r of rows) {
    const m = out.find((x) => x.key === r.received_on.slice(0, 7));
    if (m) m.value += Number(r.amount);
  }
  return out;
}

export function groupTotals<T>(rows: T[], key: (r: T) => string, value: (r: T) => number) {
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(key(r), (totals.get(key(r)) || 0) + value(r));
  return [...totals].map(([k, v]) => ({ key: k, value: v })).sort((a, b) => b.value - a.value);
}

const SLOTS = ["early morning", "morning", "afternoon", "evening", "late night"];
const slotOf = (h: number) => (h < 5 ? 4 : h < 9 ? 0 : h < 12 ? 1 : h < 17 ? 2 : h < 22 ? 3 : 4);
/** The weekday and part of day whose posts average the most views. Needs at least two posts in the slot and eight overall. */
export function bestSlot(items: ContentItem[]) {
  const posts = items.filter((c) => c.published_at && c.views > 0);
  if (posts.length < 8) return null;
  const groups = new Map<string, number[]>();
  for (const c of posts) {
    const d = new Date(c.published_at!);
    const k = `${d.toLocaleDateString("en-IN", { weekday: "long" })} ${SLOTS[slotOf(d.getHours())]}`;
    groups.set(k, [...(groups.get(k) || []), c.views]);
  }
  const avg = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const overall = avg(posts.map((c) => c.views));
  const best = [...groups].filter(([, v]) => v.length >= 2).map(([slot, v]) => ({ slot, posts: v.length, times: avg(v) / overall })).sort((a, b) => b.times - a.times)[0];
  return best && best.times > 1.1 ? best : null;
}

/** Total audience per day. Accounts keep their last known count on days without a reading. */
export function audience(snaps: Snapshot[]) {
  const days = [...new Set(snaps.map((s) => s.day))].sort();
  const last = new Map<string, number>();
  return days.map((d) => {
    for (const s of snaps) if (s.day === d) last.set(s.account_id, s.followers);
    return { day: d, value: [...last.values()].reduce((a, b) => a + b, 0) };
  });
}
