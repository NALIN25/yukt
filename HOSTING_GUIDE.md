# 🚀 Yukt — Complete Hosting Guide

## What's New in This Version

### 🎨 UI/UX Overhaul
- **New design system**: Obsidian dark + Electric Orange + Aurora Teal (trending 2026 palette)
- **Syne** font for headings, **DM Sans** for body text
- Glass morphism cards with backdrop blur
- Mobile-first bottom navigation bar (5 icons, fixed at bottom)
- Responsive across all screen sizes

### 🤖 AI Features Added
- **AI Brief Generator**: Structured campaign briefs with niche, tone, format, budget
- **Masala AI**: 3 spice levels (Mild/Medium/Fiery) for Hinglish script transformation
- **AI Compliance Checker**: Scans content URLs for brand logo, keywords, CTA, and compliance
- **AI Insights Panel**: Rotating dashboard card with posting tips and engagement suggestions

### 🔔 Notification System (Full Stack)
- **In-app notifications**: Real-time bell icon with unread count badge
- **Supabase Realtime**: Live updates via postgres_changes subscriptions
- **Auto-triggers**: DB triggers auto-create notifications on milestone changes + contract creation
- **WhatsApp**: CallMeBot integration via Edge Function (`send-notification`)
- **Email**: Resend API integration in Edge Function

### 📊 Real-time Data
- Supabase realtime enabled on: `notifications`, `campaigns`, `milestones` tables
- New `campaigns` and `campaign_creators` tables
- Notification DB triggers for milestone status changes

---

## Step 1: Set Up Supabase

### 1.1 Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Choose a region close to India (e.g., `ap-south-1` Mumbai)
3. Note your **Project URL** and **anon/public key**

### 1.2 Run Migrations
In Supabase Dashboard → **SQL Editor**, run each file in order:

```
supabase/migrations/20260329115723_*.sql  → (original: profiles, contracts, etc.)
supabase/migrations/20260330100355_*.sql  → (original: milestones, notifications)
supabase/migrations/20260330100410_*.sql  → (original: RLS policies)
supabase/migrations/20260404000001_campaigns_and_notifications.sql  → (NEW: campaigns + realtime triggers)
```

### 1.3 Enable Realtime
In Supabase Dashboard → **Database** → **Replication**:
- Enable replication for: `notifications`, `campaigns`, `milestones`

Or it's done automatically by the last migration (`ALTER PUBLICATION supabase_realtime ADD TABLE...`)

### 1.4 Deploy Edge Functions
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Deploy notification function
supabase functions deploy send-notification
supabase functions deploy masala-ai      # (already exists)
supabase functions deploy generate-brief # (already exists)
```

### 1.5 Set Edge Function Secrets
In Supabase Dashboard → **Edge Functions** → **Secrets**:

```
CALLMEBOT_API_KEY=your_callmebot_key   # for WhatsApp (get free at callmebot.com)
RESEND_API_KEY=your_resend_key          # for email (get free at resend.com)
OPENAI_API_KEY=your_openai_key          # for AI brief/masala (or use Anthropic)
```

---

## Step 2: Configure Environment Variables

Create a `.env.local` file in project root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

---

## Step 3: Deploy to Vercel (Recommended)

### 3.1 Push to GitHub
```bash
cd yukt-v2
git init
git add .
git commit -m "feat: Yukt v2 — AI-enabled creator platform"
git remote add origin https://github.com/YOUR_USERNAME/yukt.git
git push -u origin main
```

### 3.2 Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your GitHub repo
3. Framework: **Vite** (auto-detected)
4. Add environment variables:
   - `VITE_SUPABASE_URL` = your Supabase URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase anon key
5. Click **Deploy** ✓

### 3.3 Custom Domain (Optional)
In Vercel → **Settings** → **Domains** → Add `yukt.app` or your domain

---

## Step 4: Set Up WhatsApp Notifications (CallMeBot — Free)

1. Add CallMeBot on WhatsApp: Send "I allow callmebot to send me messages" to **+34 644 97 25 83**
2. You'll receive your **API key** via WhatsApp
3. Add it to Supabase Edge Function secrets as `CALLMEBOT_API_KEY`
4. Store creator/brand phone numbers in their profiles (add `phone` column if needed)

---

## Step 5: Set Up Email Notifications (Resend — Free tier)

1. Sign up at [resend.com](https://resend.com)
2. Add and verify your sending domain (e.g., `notifications@yukt.app`)
3. Copy your API key → Add to Supabase secrets as `RESEND_API_KEY`

---

## Step 6: Local Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## Project Structure

```
yukt-v2/
├── src/
│   ├── components/
│   │   ├── AppLayout.tsx         ← Header + Mobile bottom nav + Notification bell
│   │   ├── NotificationCenter.tsx ← Notification dropdown with realtime updates
│   │   ├── StatCard.tsx
│   │   ├── VibeScoreRing.tsx
│   │   ├── TaskWall.tsx
│   │   └── VibeMatch.tsx
│   ├── hooks/
│   │   └── useNotifications.ts   ← Realtime notifications hook
│   ├── lib/
│   │   ├── mock-data.ts          ← Demo data
│   │   └── supabase-realtime.ts  ← Realtime subscription helpers
│   ├── pages/
│   │   ├── Landing.tsx           ← Marketing page
│   │   ├── Auth.tsx              ← Sign in / Sign up
│   │   ├── Dashboard.tsx         ← Home with AI insights
│   │   ├── Campaigns.tsx         ← Kanban + List pipeline
│   │   ├── Contracts.tsx         ← Milestone-based contracts
│   │   ├── AIBrief.tsx           ← AI brief generator
│   │   ├── MasalaAI.tsx          ← Script spice-up AI
│   │   ├── Approvals.tsx         ← AI content compliance checker
│   │   └── Guide.tsx             ← Creator onboarding guide
│   └── index.css                 ← Complete design system
├── supabase/
│   ├── functions/
│   │   ├── masala-ai/            ← Existing AI script function
│   │   ├── generate-brief/       ← Existing brief function
│   │   └── send-notification/    ← NEW: WhatsApp + Email alerts
│   └── migrations/               ← All DB migrations
└── HOSTING_GUIDE.md
```

---

## Checklist Before Going Live

- [ ] Supabase project created and migrations run
- [ ] Realtime enabled for notifications, campaigns, milestones tables
- [ ] Edge functions deployed (masala-ai, generate-brief, send-notification)
- [ ] Environment variables set in Vercel
- [ ] CallMeBot API key configured for WhatsApp alerts
- [ ] Resend API key configured for email alerts
- [ ] Custom domain connected (optional)
- [ ] Test sign-up flow (creator + brand)
- [ ] Test notification bell in dashboard

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS + Custom Design System |
| Animations | Framer Motion |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Realtime | Supabase Realtime (postgres_changes) |
| Edge Functions | Deno (Supabase Functions) |
| AI | OpenAI GPT / Anthropic Claude (via Edge Functions) |
| WhatsApp | CallMeBot API (free) |
| Email | Resend API |
| Hosting | Vercel |
| Icons | Lucide React |

---

*Built with ❤️ for India's creator economy. Questions? Open an issue on GitHub.*
