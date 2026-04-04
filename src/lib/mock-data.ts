export type UserRole = 'creator' | 'brand';

export interface Campaign {
  id: string;
  brandName: string;
  title: string;
  totalBudget: number;
  status: 'draft' | 'active' | 'completed';
  deadline: string;
  creators: CreatorStatus[];
}

export interface CreatorStatus {
  id: string;
  name: string;
  avatar: string;
  stage: 'scripting' | 'editing' | 'live';
  payout: number;
}

export interface WalletData {
  earned: number;
  pending: number;
  totalProjects: number;
  vibeScore: number;
}

export interface Task {
  id: string;
  campaignTitle: string;
  brandName: string;
  deadline: string;
  stage: 'scripting' | 'editing' | 'review' | 'live';
  payout: number;
}

export const mockWallet: WalletData = {
  earned: 145000,
  pending: 62000,
  totalProjects: 12,
  vibeScore: 88,
};

export const mockTasks: Task[] = [
  { id: '1', campaignTitle: 'Summer Skincare Drop', brandName: 'GlowUp India', deadline: '2026-04-05', stage: 'scripting', payout: 15000 },
  { id: '2', campaignTitle: 'Chai Pe Charcha - Ep 3', brandName: 'ChaiBrew Co', deadline: '2026-04-02', stage: 'editing', payout: 25000 },
  { id: '3', campaignTitle: 'Sneaker Unboxing Reel', brandName: 'KickStreet', deadline: '2026-04-10', stage: 'review', payout: 18000 },
  { id: '4', campaignTitle: 'Desi Tech Review', brandName: 'GadgetGuru', deadline: '2026-03-31', stage: 'live', payout: 30000 },
  { id: '5', campaignTitle: 'Fitness Challenge', brandName: 'FitIndia Pro', deadline: '2026-04-15', stage: 'scripting', payout: 20000 },
];

export const mockCampaigns: Campaign[] = [
  {
    id: '1',
    brandName: 'GlowUp India',
    title: 'Summer Skincare Drop',
    totalBudget: 200000,
    status: 'active',
    deadline: '2026-04-15',
    creators: [
      { id: 'c1', name: 'Priya Sharma', avatar: '👩🏽', stage: 'scripting', payout: 15000 },
      { id: 'c2', name: 'Ravi Kumar', avatar: '👨🏾', stage: 'editing', payout: 20000 },
      { id: 'c3', name: 'Ananya Desai', avatar: '👩🏻', stage: 'live', payout: 25000 },
    ],
  },
  {
    id: '2',
    brandName: 'ChaiBrew Co',
    title: 'Chai Pe Charcha Series',
    totalBudget: 350000,
    status: 'active',
    deadline: '2026-04-30',
    creators: [
      { id: 'c4', name: 'Arjun Patel', avatar: '👨🏽', stage: 'scripting', payout: 25000 },
      { id: 'c5', name: 'Meera Joshi', avatar: '👩🏾', stage: 'scripting', payout: 22000 },
      { id: 'c6', name: 'Vikram Singh', avatar: '👨🏻', stage: 'editing', payout: 28000 },
    ],
  },
  {
    id: '3',
    brandName: 'KickStreet',
    title: 'Sneaker Culture Reels',
    totalBudget: 150000,
    status: 'draft',
    deadline: '2026-05-01',
    creators: [
      { id: 'c7', name: 'Zara Khan', avatar: '👩🏽', stage: 'scripting', payout: 18000 },
    ],
  },
];

export function formatINR(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}
