import { BarChart3, CalendarDays, Compass, FileSignature, Home, IndianRupee, Link2, Megaphone, MessageCircle, Settings, Sparkles, UsersRound, Users, Zap, type LucideIcon } from "lucide-react";

interface NavItem { to: string; name: string; icon: LucideIcon }
const ROSTER = "/dashboard/roster";
/** The roster only means something to people who work with creators. */
export const navFor = (roster: boolean) => (roster ? NAV : NAV.map((g) => g.filter((n) => n.to !== ROSTER)));
const NAV: NavItem[][] = [
  [
    { to: "/dashboard", name: "Overview", icon: Home },
    { to: ROSTER, name: "Creators", icon: UsersRound },
    { to: "/dashboard/ai", name: "AI studio", icon: Sparkles },
    { to: "/dashboard/automations", name: "Automations", icon: Zap },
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
