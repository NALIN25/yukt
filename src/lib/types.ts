export type Role = "creator" | "brand" | "manager";
export type PlatformId =
  | "instagram" | "facebook" | "youtube" | "whatsapp" | "linkedin" | "x" | "tiktok" | "threads" | "snapchat" | "pinterest" | "other";

export interface Profile {
  id: string;
  user_id: string;
  name: string;
  avatar_url: string | null;
  role: Role;
  headline: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  niches: string[];
  languages: string[];
  rate_from: number | null;
  available: boolean;
  onboarded: boolean;
  created_at: string;
}
export interface PrivateDetails { user_id: string; upi_id: string | null; gstin: string | null; phone: string | null }
export interface SocialAccount {
  id: string;
  user_id: string;
  platform: PlatformId;
  handle: string;
  url: string | null;
  followers: number;
  avg_views: number | null;
  engagement_rate: number | null;
  source: "manual" | "api";
  sync_error: string | null;
  last_synced_at: string | null;
  created_at: string;
}
export interface Snapshot { account_id: string; user_id: string; day: string; followers: number }
export type ContentKind = "reel" | "short" | "video" | "post" | "story";
export type ContentStatus = "idea" | "draft" | "scheduled" | "published";
export interface ContentItem {
  id: string;
  user_id: string;
  account_id: string | null;
  platform: PlatformId;
  kind: ContentKind;
  title: string;
  caption: string | null;
  url: string | null;
  thumbnail_url: string | null;
  status: ContentStatus;
  scheduled_for: string | null;
  published_at: string | null;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  watch_minutes: number | null;
  revenue: number | null;
  source: "manual" | "api";
  created_at: string;
}
export type RevenueKind = "brand_deal" | "ads" | "affiliate" | "subscriptions" | "products" | "other";
export interface RevenueEntry {
  id: string;
  user_id: string;
  kind: RevenueKind;
  platform: PlatformId | null;
  amount: number;
  received_on: string;
  note: string | null;
  source: "manual" | "contract" | "api";
}
export interface Campaign {
  id: string;
  brand_id: string;
  title: string;
  description: string | null;
  niche: string | null;
  total_budget: number;
  status: "draft" | "active" | "completed" | "cancelled";
  deadline: string | null;
  content_format: string | null;
  guidelines: string | null;
  created_at: string;
}
export type Stage = "scripting" | "editing" | "review" | "live";
export interface CampaignCreator { id: string; campaign_id: string; creator_id: string; stage: Stage; payout: number; joined_at: string }
export interface Application {
  id: string;
  campaign_id: string;
  creator_id: string;
  pitch: string;
  rate: number;
  status: "pending" | "accepted" | "declined";
  created_at: string;
}
export interface Contract {
  id: string;
  brand_id: string;
  creator_id: string;
  campaign_id: string | null;
  title: string;
  total_amount: number;
  status: "draft" | "active" | "completed" | "cancelled";
  guidelines: string | null;
  deadline: string | null;
  created_at: string;
}
export interface Milestone {
  id: string;
  contract_id: string;
  title: string;
  percentage: number;
  amount: number;
  status: "pending" | "in_review" | "approved" | "paid";
  submission_url: string | null;
  feedback: string | null;
  paid_at: string | null;
  created_at: string;
}
export type TeamRole = "manager" | "editor" | "analyst";
export interface TeamMember {
  id: string;
  owner_id: string;
  member_id: string;
  role: TeamRole;
  status: "invited" | "active";
  initiated_by: string;
  note: string | null;
  created_at: string;
}
export interface Conversation { id: string; user_a: string; user_b: string; last_message: string | null; last_message_at: string }
export interface Message { id: string; conversation_id: string; sender_id: string; body: string; read_at: string | null; created_at: string }
export interface Notification { id: string; recipient_id: string; type: string; message: string; read_at: string | null; created_at: string }

export interface AutomationSettings { user_id: string; switched_off: string[] }

export interface Tables {
  automation_settings: AutomationSettings;
  profiles: Profile;
  private_details: PrivateDetails;
  social_accounts: SocialAccount;
  account_snapshots: Snapshot;
  content_items: ContentItem;
  revenue_entries: RevenueEntry;
  campaigns: Campaign;
  campaign_creators: CampaignCreator;
  campaign_applications: Application;
  contracts: Contract;
  milestones: Milestone;
  team_members: TeamMember;
  conversations: Conversation;
  messages: Message;
  notifications: Notification;
}
export type TableName = keyof Tables;
