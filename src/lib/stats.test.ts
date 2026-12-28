import { describe, expect, it } from "vitest";
import { cleanUrl, compact, due } from "./format";
import { audience, bestSlot, buckets, byMonth, change, engagement, inWindow } from "./stats";
import type { ContentItem, RevenueEntry } from "./types";

const post = (o: Partial<ContentItem>) => ({ views: 0, likes: 0, comments: 0, shares: 0, saves: 0, published_at: null, ...o }) as ContentItem;
const now = Date.parse("2026-12-28T12:00:00Z");

describe("stats", () => {
  it("measures engagement only on posts that report views", () => {
    expect(engagement([post({ views: 100, likes: 8, shares: 2 }), post({ likes: 50 })])).toBe(10);
    expect(engagement([post({ likes: 5 })])).toBeNull();
  });
  it("does not invent a change when there is no earlier period", () => {
    expect(change(50, 0)).toBeNull();
    expect(change(150, 100)).toBe(50);
  });
  it("splits this period from the one before it without overlap", () => {
    const rows = ["2026-12-20T00:00:00Z", "2026-11-20T00:00:00Z", "2026-12-30T00:00:00Z"].map((d) => post({ published_at: d }));
    expect(inWindow(rows, (r) => r.published_at, 30, 0, now)).toHaveLength(1);
    expect(inWindow(rows, (r) => r.published_at, 30, 30, now)).toHaveLength(1);
  });
  it("keeps empty buckets and loses no value", () => {
    const b = buckets([post({ views: 7, published_at: "2026-12-27T00:00:00Z" })], (r) => r.published_at, (r) => r.views, 90, now);
    expect(b).toHaveLength(13);
    expect(b[12].value).toBe(7);
    expect(b.reduce((s, x) => s + x.value, 0)).toBe(7);
  });
  it("groups revenue across a year boundary", () => {
    const m = byMonth([{ received_on: "2025-12-31", amount: 10 }, { received_on: "2026-01-01", amount: 5 }] as RevenueEntry[], 3, new Date(2026, 1, 15));
    expect(m.map((x) => x.value)).toEqual([10, 5, 0]);
  });
  it("needs enough posts before naming a best time", () => {
    const at = (d: string, views: number) => post({ published_at: d, views });
    const quiet = Array.from({ length: 7 }, (_, i) => at(`2026-12-${10 + i}T09:30:00`, 100));
    expect(bestSlot(quiet)).toBeNull();
    const best = bestSlot([...quiet, at("2026-12-18T19:00:00", 900), at("2026-12-25T19:00:00", 1100)]);
    expect(best?.slot).toBe("Friday evening");
    expect(best?.posts).toBe(2);
  });
  it("carries follower counts forward", () => {
    const s = (account_id: string, day: string, followers: number) => ({ account_id, day, followers, user_id: "u" });
    expect(audience([s("a", "2026-01-01", 10), s("b", "2026-01-02", 5), s("a", "2026-01-03", 12)]).map((x) => x.value)).toEqual([10, 15, 17]);
  });
});

describe("format", () => {
  it("uses lakh and crore", () => {
    expect([950, 12900, 420000, 13000000].map(compact)).toEqual(["950", "12.9K", "4.2L", "1.3Cr"]);
  });
  it("accepts only web links", () => {
    expect(cleanUrl("instagram.com/x")).toBe("https://instagram.com/x");
    expect(cleanUrl("javascript:alert(1)")).toBeNull();
    expect(cleanUrl("hello")).toBeNull();
  });
  it("names late work", () => {
    expect(due(new Date(Date.now() - 2 * 86400000).toISOString())).toBe("2 days late");
    expect(due(new Date().toISOString())).toBe("today");
  });
});
