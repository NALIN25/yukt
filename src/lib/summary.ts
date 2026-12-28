import { PLATFORMS } from "./platforms";
import { byMonth, change, engagement, groupTotals, inWindow, sum } from "./stats";
import { store } from "./store";
import type { ContentItem } from "./types";

const line = (c: ContentItem) => ({
  title: c.title, platform: c.platform, format: c.kind, date: c.published_at?.slice(0, 10), views: c.views, likes: c.likes, comments: c.comments, shares: c.shares, saves: c.saves,
});
export const topPosts = (items: ContentItem[], n: number) => [...items].sort((a, b) => b.views - a.views).slice(0, n).map(line);

/** The figures the assistant may use to answer. WhatsApp numbers and private details are never included. */
export async function summary(ownerId: string, money: boolean) {
  const db = store();
  const mine = { eq: { user_id: ownerId } };
  const [accounts, content, revenue, contracts] = await Promise.all([
    db.list("social_accounts", mine), db.list("content_items", mine),
    money ? db.list("revenue_entries", mine) : [], money ? db.list("contracts", { any: [["brand_id", ownerId], ["creator_id", ownerId]] }) : [],
  ]);
  const published = content.filter((c) => c.status === "published");
  const recent = inWindow(published, (c) => c.published_at, 30);
  const before = inWindow(published, (c) => c.published_at, 30, 30);
  return {
    today: new Date().toISOString().slice(0, 10),
    accounts: accounts.filter((a) => a.platform !== "whatsapp").map((a) => ({ platform: PLATFORMS[a.platform].name, followers: a.followers })),
    last_30_days: { posts: recent.length, views: sum(recent, (c) => c.views), engagement_percent: engagement(recent), views_change_percent: change(sum(recent, (c) => c.views), sum(before, (c) => c.views)) },
    average_views_by_format: groupTotals(published, (c) => `${c.platform} ${c.kind}`, (c) => c.views).map((g) => {
      const posts = published.filter((c) => `${c.platform} ${c.kind}` === g.key).length;
      return { format: g.key, posts, average_views: Math.round(g.value / posts) };
    }),
    best_posts: topPosts(published, 5),
    latest_posts: [...published].sort((a, b) => (b.published_at! > a.published_at! ? 1 : -1)).slice(0, 5).map(line),
    planned: content.filter((c) => c.status === "scheduled").map((c) => ({ title: c.title, platform: c.platform, when: c.scheduled_for?.slice(0, 10) })),
    ...(money && {
      income_by_month_rupees: byMonth(revenue, 6).map((m) => ({ month: m.key, amount: m.value })),
      contracts: contracts.map((c) => ({ title: c.title, amount: c.total_amount, status: c.status, due: c.deadline?.slice(0, 10) })),
    }),
  };
}
