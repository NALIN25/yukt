import type { Act, Pack, Plan, Review } from "./ai";

/** Ready-made example answers for the demo. They match the made-up account in demo.ts. */
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const texts: Record<string, string> = {
  script: `### Hook options
1. "My nani laughed at my ₹900 serum."
2. "Dry skin at 6 AM? Do this before chai."
3. "Three products. That is the whole routine."

### Script
- **0 to 3s:** Close on bare skin in window light. *"Yeh filter nahi hai. This is December skin."*
- **3 to 12s:** Damp face, two drops of serum. *"Geeli skin pe lagao. That one step changed everything."* On screen: **Apply on damp skin**
- **12 to 22s:** Moisturiser, pressed in. *"Press karo, ragdo mat."*
- **22 to 30s:** Same window, six hours later. *"No touch-up. Paid partnership with Saanjh."* On screen: **#ad**

### Why it works
Your Hindi-first reels hold attention best, and the bare-skin opening makes a claim the viewer can check with their own eyes.`,
  ideas: `### 1. Hair oiling, part two: the wash day
**Reel.** "You asked how nani gets the oil out." Part one is your most viewed reel at 1.6L, and the comments ask this.

### 2. Dupatta drapes for a scooter ride
**Reel.** "Drape number three survived 40 km/h." Your drapes reel reached 1.4L in 30 seconds of runtime.

### 3. The ₹500 routine, one month later
**YouTube video.** "I said it was enough. Was it?" Follow-ups let you reuse a proven title.

### Start with
The hair oiling follow-up. It answers a question your audience is already asking.`,
  caption: `### Captions
1. December took my glow, so I took it back in three steps. Which one do you skip?
2. Bina filter, bina ring light. Bas window aur 20 minutes. Save this for the next cold morning.
3. Dry patches? It is probably not the product. It is when you apply it.

### Hashtags
#WinterSkin #DrySkinCare #IndianSkincare #SkincareRoutine #BeautyReels #PuneCreator #BarrierRepair #MorningRoutine

### First comment
Tell me your skin type and I will reply with the one step I would change.`,
  repurpose: `### Instagram Reel
**Hook:** "Geeli skin pe lagao." Then the three steps in 25 seconds, one cut per product.

### YouTube Short
**Hook:** "Why your serum does nothing in winter." Add the reason behind damp skin, since Shorts viewers search for answers.

### LinkedIn
A 120-word post on testing a product for three weeks before saying yes to a brand, and what that does to trust.

### WhatsApp
"New reel is up. If your skin is dry this week, step two is for you." Send in the evening, when your list replies most.`,
  brief: `### Goal
Show how the sunscreen holds up on a two-wheeler commute.

### Must include
- The product applied on camera, on bare skin
- One shot after at least two hours outdoors
- "Paid partnership" on screen and #ad in the caption

### Avoid
Medical claims, before-and-after filters, naming other brands.

### Script outline
Leave home, apply, ride, arrive, close-up in daylight, honest verdict.

### Payment
30% when the script is approved, 70% once it is live.`,
  insights: `### What the numbers say
- **Reels carry you.** Your five best posts are all reels, led by hair oiling at 1.6L views.
- **YouTube earns more per view.** One dermatologist video brought in ₹6,900 from 72,100 views.
- **Facebook is quiet.** The last video there reached 12,400 people.

### What to do next
1. Film a follow-up to hair oiling this week.
2. Turn your best reel into a long YouTube video.
3. Post to Facebook only what already worked elsewhere.

### Watch out
Two months hold most of your brand income. A gap there would show.`,
  pitch: `Hi! I read your brief twice, because it asks for real skin in real light, and that is how I already film.

My idea: the same window, the same time, for ten mornings. No filter, one line a day, so viewers see the texture change for themselves.

I can send the script within three days. Shall I start with a rough storyboard?`,
};
export const sampleText = (task: string) => texts[task] ?? texts.ideas;

export function sampleChat(question: string): { text: string; act?: Act } {
  const q = question.toLowerCase();
  if (/plan|next week|calendar|schedule|post next/.test(q))
    return {
      text: "Your evening reels do best, so I prepared three for this week: two follow-ups to posts that already worked, and one short for YouTube. Check them below and add the ones you like.",
      act: { name: "add_posts", input: { posts: [
        { title: "Hair oiling, part two: wash day", platform: "instagram", kind: "reel", date: day(2), caption: "You asked how nani gets the oil out." },
        { title: "Dupatta drapes for a scooter ride", platform: "instagram", kind: "reel", date: day(4), caption: "Drape number three survived 40 km/h." },
        { title: "Why serum fails in winter", platform: "youtube", kind: "short", date: day(6), caption: "It is not the product. It is when you apply it." },
      ] } },
    };
  if (/earn|income|money|revenue|paid/.test(q)) return { text: "Brand deals bring in the most, followed by YouTube ads at about **₹14,000 a month**. Your last contract payment was **₹13,500** for the Winter glow script. ₹31,500 more is waiting on the brand's review." };
  return { text: "**\"Hair oiling, the way my nani does it\"** is your best post, with **1.6L views** and 10.2% engagement. Your next two are also reels under 30 seconds, posted in the evening. Family stories and quick how-tos are what your audience shares.\n\nWant me to plan a follow-up for this week?" };
}

const plan: Plan = {
  headline: "Reels bring 4 of your 5 best posts, and hair oiling is still ahead at 1.6L views.",
  moves: [
    { title: "Hair oiling, part two: wash day", platform: "instagram", kind: "reel", why: "Part one is your most viewed post, at 1.6L.", opening: "You asked how nani gets the oil out.", in_days: 2 },
    { title: "Dupatta drapes for a scooter ride", platform: "instagram", kind: "reel", why: "The drapes reel reached 1.4L with 9.4% engagement.", opening: "Drape number three survived 40 km/h.", in_days: 4 },
    { title: "Dermatologist answers your comments", platform: "youtube", kind: "video", why: "The first one earned ₹6,900, more than any other video.", opening: "I took your 12 angriest comments to a doctor.", in_days: 7 },
  ],
};
const pack: Pack = {
  title: "Hair oiling, part two: wash day",
  hooks: ["You asked how nani gets the oil out.", "Two shampoos? Nani says never.", "Tel lagana easy hai. Nikalna nahi."],
  script: [
    { time: "0-3s", shot: "Oiled braid in hand, nani laughing behind", say: "Tel toh laga liya. Ab nikaalein kaise?", screen: "Wash day" },
    { time: "3-10s", shot: "Pouring besan and water into a steel bowl", say: "Pehle besan. Shampoo baad mein, aur sirf ek baar.", screen: "2 spoons besan + water" },
    { time: "10-20s", shot: "Working the paste through the roots", say: "Roots pe do minute. Ends pe bilkul nahi.", screen: "Roots only" },
    { time: "20-27s", shot: "Dry hair moving in window light", say: "No frizz, no conditioner. Nani 1, internet 0.", screen: "" },
    { time: "27-30s", shot: "Nani looks at the camera", say: "Part three mein kya chahiye? Batao.", screen: "Part 3?" },
  ],
  cover: "Nani's wash day",
  caption: "Part one got the oil in. This is how nani gets it out, with one bowl and one shampoo. Save it for Sunday.",
  hashtags: ["#HairOiling", "#NaniKeNuskhe", "#IndianHairCare", "#WashDay", "#BesanForHair", "#HairCareReels", "#DesiHair", "#SundayRoutine"],
  reply: "What did your nani use instead of shampoo?",
};
const review: Review = {
  verdict: "needs_changes",
  summary: "Strong and honest. Add the paid label and soften one claim.",
  checks: [
    { label: "Brand name mentioned", status: "pass", note: "Named in the first line of the caption." },
    { label: "Paid partnership disclosed", status: "fail", note: "The caption has no #ad or \"Paid partnership\"." },
    { label: "No medical claims", status: "warn", note: "\"Heals dry skin\" can read as a medical claim. Try \"helped my dry patches\"." },
  ],
  check_yourself: ["The product label is readable on screen", "The paid label is visible in the first seconds"],
  suggested_caption: "Three weeks with Saanjh's night serum, same window, no filter. It helped my dry patches. Paid partnership #ad",
};
export const sampleShaped = { plan, pack, review };
