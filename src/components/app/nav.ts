import { BarChart3, CalendarDays, Compass, FileSignature, Home, IndianRupee, Link2, Megaphone, MessageCircle, Settings, Sparkles, Users, type LucideIcon } from "lucide-react";

interface NavItem { to: string; name: string; icon: LucideIcon }
export const NAV: NavItem[][] = [
  [
    { to: "/dashboard", name: "Overview", icon: Home },
    { to: "/dashboard/ai", name: "AI studio", icon: Sparkles },
  ],
  [
    { to: "/dashboard/analytics", name: "Analytics", icon: BarChart3 },
    { to: "/dashboard/content", name: "Content", icon: CalendarDays },
    { to: "/dashboard/revenue", name: "Revenue", icon: IndianRupee },
  ],
  [
    { to: "/dashboard/discover", name: "Discover", icon: Compass },
    { to: "/dashboard/campaigns", name: "Campaigns", icon: Megaphone },
    { to: "/dashboard/contracts", name: "Contracts", icon: FileSignature },
    { to: "/dashboard/messages", name: "Messages", icon: MessageCircle },
    { to: "/dashboard/team", name: "Team", icon: Users },
  ],
  [
    { to: "/dashboard/accounts", name: "Accounts", icon: Link2 },
    { to: "/dashboard/settings", name: "Settings", icon: Settings },
  ],
];
