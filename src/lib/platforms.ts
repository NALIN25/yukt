import type { ContentKind, ContentStatus, PlatformId, RevenueKind, Role, TeamRole } from "./types";

export const PLATFORMS: Record<PlatformId, { name: string; color: string; short: string; followers: string }> = {
  instagram: { name: "Instagram", color: "#c9307a", short: "Ig", followers: "followers" },
  youtube: { name: "YouTube", color: "#d02a1e", short: "Yt", followers: "subscribers" },
  facebook: { name: "Facebook", color: "#1c66d6", short: "Fb", followers: "followers" },
  whatsapp: { name: "WhatsApp", color: "#0c7f43", short: "Wa", followers: "contacts" },
  linkedin: { name: "LinkedIn", color: "#0a63b5", short: "in", followers: "followers" },
  x: { name: "X", color: "#23262d", short: "X", followers: "followers" },
  tiktok: { name: "TikTok", color: "#3a3d46", short: "Tt", followers: "followers" },
  threads: { name: "Threads", color: "#2b2d34", short: "@", followers: "followers" },
  snapchat: { name: "Snapchat", color: "#7a6a00", short: "Sc", followers: "subscribers" },
  pinterest: { name: "Pinterest", color: "#b5121b", short: "P", followers: "followers" },
  other: { name: "Other", color: "#5a6072", short: "•", followers: "followers" },
};
export const platformIds = Object.keys(PLATFORMS) as PlatformId[];
/** Platforms with an official API that Yukt can sync. */
export const SYNCED: PlatformId[] = ["instagram", "youtube", "facebook"];

export const KINDS: Record<ContentKind, string> = { reel: "Reel", short: "Short", video: "Video", post: "Post", story: "Story" };
export const STATUSES: Record<ContentStatus, string> = { idea: "Idea", draft: "Draft", scheduled: "Planned", published: "Published" };
export const REVENUE: Record<RevenueKind, string> = {
  brand_deal: "Brand deals", ads: "Ad revenue", affiliate: "Affiliate", subscriptions: "Subscriptions", products: "Products", other: "Other",
};
export const ROLES: Record<Role, { name: string; blurb: string }> = {
  creator: { name: "Creator", blurb: "I make content and work with brands." },
  brand: { name: "Brand", blurb: "I hire creators and managers." },
  manager: { name: "Social media manager", blurb: "I run accounts for creators and brands." },
};
export const TEAM_ROLES: Record<TeamRole, { name: string; blurb: string }> = {
  manager: { name: "Manager", blurb: "Content, analytics, revenue and contract work" },
  editor: { name: "Editor", blurb: "Content and analytics, no money" },
  analyst: { name: "Analyst", blurb: "Can look at analytics and revenue, not change content" },
};
export const NICHES = [
  "Beauty", "Fashion", "Food", "Travel", "Tech", "Gaming", "Fitness", "Finance", "Education", "Comedy", "Lifestyle", "Parenting", "Music", "Business",
];
export const LANGUAGES = ["English", "Hindi", "Hinglish", "Bengali", "Gujarati", "Kannada", "Malayalam", "Marathi", "Punjabi", "Tamil", "Telugu", "Urdu"];
export const CAMPAIGN_STATUS = { draft: "Draft", active: "Open", completed: "Finished", cancelled: "Closed" } as const;
