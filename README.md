# Yukt

A platform that joins creators, brands and social media managers.

- **All platforms together:** Instagram, Facebook, YouTube, WhatsApp, LinkedIn, X and others in one place
- **Find and hire each other:** public profiles, search, direct messages, campaigns with applications, contracts with steps. Managers can be hired, or offer their help
- **Analytics and revenue:** every reel, short, video and post in one report, and income from deals, ads and affiliates by month
- **AI studio:** scripts, ideas from your own numbers, captions, versions for each platform, brand briefs, a check before a paid post goes live, and questions about your accounts from the search bar (Ctrl or ⌘ + K)
- **Demo mode:** the home page opens the whole app with made-up data, no account needed

## Run it

```sh
npm install
npm run dev        # the app, on http://localhost:8080
npx netlify dev    # the app with the server functions (AI, account connections)
npm test
npm run typecheck
```

Setting up Supabase, Netlify, AI and the platform connections is described in [SETUP.md](SETUP.md).

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/pages` | One file per screen |
| `src/components/app` | Shared pieces: frame, charts, people cards, AI answers |
| `src/lib/store.ts` | All reading and writing of data. `demo.ts` is the same thing in memory |
| `netlify/functions` | AI, connecting accounts, syncing numbers every 6 hours |
| `supabase/migrations` | The database, including who may see and change what |
| `supabase/tests/rules.sql` | Checks of those access rules |

## Good to know

- Yukt plans posts and tracks them. It does not publish to the platforms for you.
- It records contracts and payments. It does not hold or move money.
- WhatsApp has no public analytics, so its numbers are typed in by hand.
