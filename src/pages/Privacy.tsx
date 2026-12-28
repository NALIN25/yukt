import { Logo, useTitle } from "@/components/app/bits";

const PARTS: [string, string][] = [
  ["What Yukt keeps", "Your email, your profile, the accounts and content you add, your messages, campaigns, contracts and income entries. It is stored in a Supabase database and the site runs on Netlify."],
  ["What other members see", "Your public profile, your handles, follower counts, average views and engagement. They do not see your email, WhatsApp number, income, drafts, payment details or messages with others."],
  ["Your team", "People you add to your team see what their role allows, listed on the Team page. You can remove them at any time and their access ends at once."],
  ["Connected platforms", "If you connect Instagram, Facebook or YouTube, Yukt reads your profile, posts and their statistics, then again every hour and when you open Yukt. Meta also tells Yukt when your Instagram gets a new comment or mention, so the numbers can be refreshed. The comment itself is not kept. It cannot post, delete or message for you. Access keys are kept where neither you nor other members can read them, and are deleted when you remove the account in Yukt. You can also withdraw access in the platform's own settings."],
  ["AI tools", "When you use an AI tool, the text you enter and, where the tool says so, a summary of your account's numbers and post titles are sent to Anthropic's Claude to write the answer. Today's plan does this once a day when you open Yukt, and you can switch it off on the Automations page. Your payment details, WhatsApp number and private messages are never included."],
  ["Photos on the home page", "They load from Unsplash, which can see your IP address and browser when you open that page. Nothing else on Yukt loads from there."],
  ["Payments", "Yukt records contracts and payments between members. It does not hold or move money."],
  ["Removing your data", "You can delete accounts, content and income entries yourself. To delete your whole account, contact the person who runs this site."],
];
export default function Privacy() {
  useTitle("Privacy");
  return (
    <div className="container py-6">
      <Logo />
      <main className="mx-auto max-w-2xl py-10"><h1 className="text-3xl font-bold">Privacy</h1><p className="mt-3 text-lg text-muted-foreground">What Yukt stores about you, who can see it and where it goes.</p><dl className="mt-8 divide-y border-y">{PARTS.map(([t, d]) => <div key={t} className="py-5"><dt className="font-heading text-lg font-semibold">{t}</dt><dd className="mt-1">{d}</dd></div>)}</dl></main>
    </div>
  );
}
