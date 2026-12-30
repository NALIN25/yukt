interface NavItem { to: string; name: string }
const ROSTER = "/dashboard/roster";
/** The roster only means something to people who work with creators. */
export const navFor = (roster: boolean) => (roster ? NAV : NAV.map((g) => g.filter((n) => n.to !== ROSTER)));
const NAV: NavItem[][] = [
  [
    { to: "/dashboard", name: "Overview" },
    { to: ROSTER, name: "Creators" },
    { to: "/dashboard/ai", name: "AI studio" },
    { to: "/dashboard/automations", name: "Automations" },
  ],
  [
    { to: "/dashboard/analytics", name: "Analytics" },
    { to: "/dashboard/content", name: "Content" },
    { to: "/dashboard/revenue", name: "Revenue" },
  ],
  [
    { to: "/dashboard/discover", name: "Discover" },
    { to: "/dashboard/campaigns", name: "Campaigns" },
    { to: "/dashboard/contracts", name: "Contracts" },
    { to: "/dashboard/messages", name: "Messages" },
    { to: "/dashboard/team", name: "Team" },
  ],
  [
    { to: "/dashboard/accounts", name: "Accounts" },
    { to: "/dashboard/settings", name: "Settings" },
  ],
];
