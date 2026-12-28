import { ArrowRight, Check, Moon, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo, PlatformIcon, useTitle } from "@/components/app/bits";
import { Reveal, still, useSeen } from "@/components/app/motion";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import type { DemoRole } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Free photos from Unsplash, loaded from their servers as their licence asks. The people in them are not Yukt members. */
const src = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
function Photo({ id, alt, className, sizes = "(min-width: 1024px) 50vw, 100vw", first }: { id: string; alt: string; className?: string; sizes?: string; first?: boolean }) {
  return <img src={src(id, 1200)} srcSet={[600, 900, 1200, 1800, 2400].map((w) => `${src(id, w)} ${w}w`).join(", ")} sizes={sizes} alt={alt} loading={first ? "eager" : "lazy"} decoding="async" className={cn("bg-muted object-cover", className)} {...(first && { fetchpriority: "high" })} />;
}
const CREDITS = [["Anurag Jamwal", "72PU5KtP6Fw"], ["Marc Kleen", "L9Zhig4EMLc"], ["Elsa Olofsson", "Pm0K9Y3EPUc"], ["Ngital", "RdEFWm0N84o"], ["Jay", "THWxB9ZtPto"], ["Sanket Mishra", "iSGWps8pkZQ"]];

const Slip = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("rounded-xl border bg-card p-4 text-card-foreground shadow-xl shadow-black/10", className)}>{children}</div>;
const Line = ({ name, value, note }: { name: string; value: string; note?: string }) => <li className="flex items-baseline justify-between gap-4 py-2.5"><span className="min-w-0"><span className="block truncate">{name}</span>{note && <span className="text-sm text-muted-foreground">{note}</span>}</span><span className="shrink-0 font-semibold tabular-nums">{value}</span></li>;

const SIDES: { role: DemoRole; tab: string; title: string; text: string; points: string[]; photo: string; alt: string; card: ReactNode }[] = [
  {
    role: "creator", tab: "Creators", title: "You film. The rest is already sorted.",
    text: "Every reel, short and video in one list, next to the brand work it was made for and the money it brought in.",
    points: ["See which post earned you followers and which one earned you rent", "Apply to a brand's campaign, agree the steps, send the cut for approval", "Know who still owes you, and for what"],
    photo: "1607081692245-419edffb5462", alt: "A man in an orange jacket filming himself on his phone",
    card: <><p className="font-semibold">December so far</p><ul className="mt-1 divide-y text-[15px]"><Line name="Winter reels, step one" note="Brand deal, paid" value="₹13,500" /><Line name="YouTube ads" value="₹14,200" /><Line name="Winter reels, step two" note="With the brand for review" value="₹31,500" /></ul></>,
  },
  {
    role: "brand", tab: "Brands", title: "Ten creators, no spreadsheet.",
    text: "Post one brief, compare who applied, and follow each creator from script to live post without hunting through chats.",
    points: ["Search by niche, language, city, reach and starting price", "Approve the script before anyone films", "See at a glance who is late, who is waiting for you and who has been paid"],
    photo: "1612817288484-6f916006741a", alt: "Skin care bottles laid out for a product shoot",
    card: <><p className="font-semibold">Sunscreen for commuters</p><ul className="mt-1 divide-y text-[15px]"><Line name="Food creator, Kochi" note="Script approved" value="₹28,000" /><Line name="Tech creator, Guwahati" note="Work to review" value="₹35,000" /><Line name="Fitness creator, Delhi" note="Due in 4 days" value="₹22,000" /></ul></>,
  },
  {
    role: "manager", tab: "Managers", title: "All your clients, in one list.",
    text: "Open Yukt and see every account you run: whose views dropped, who has nothing planned, which offer needs an answer.",
    points: ["Move between clients in one click, with no shared passwords", "Plan their week, answer their briefs, report their numbers", "Get found and hired by creators and brands"],
    photo: "1781246212288-7fa538344718", alt: "Six colleagues working around one table",
    card: <><p className="font-semibold">Needs you today</p><ul className="mt-1 divide-y text-[15px]"><Line name="Beauty client" note="1 offer to answer" value="4.5L views" /><Line name="Food client" note="Nothing planned" value="4L views" /><Line name="Fitness client" note="Reel due tomorrow" value="2.1L views" /></ul></>,
  },
];

const STEPS = [
  ["You press one button", "Connect with Meta, choose your Instagram and Facebook Page, and allow Yukt to read them. It cannot post or message for you."],
  ["About a minute later", "Your recent posts are there with their views, likes, comments, shares and saves. Nothing to type."],
  ["Every hour after that", "The numbers refresh by themselves, and again whenever you come back to Yukt. YouTube works the same way."],
  ["At 8 each morning", "You hear about what is due today, and which post is running at twice your usual views."],
];
const JOBS = [
  ["A brand marks a step as paid", "It lands in your income for the month"], ["You accept a creator's application", "The contract is written from your brief"],
  ["A post passes twice your usual views", "You get told, while a follow-up still helps"], ["A deadline is two days away", "You get a reminder with the contract"], ["Work waits two days for approval", "The brand gets a nudge, not another message from you"],
];

const QUESTION = "What should I post this week?";
const ANSWER = "Your hair oiling reel is still your best at 1.6L views, and people keep asking how to wash it out. Film that first. I have put two posts together for you.";
/** An example conversation that writes itself once it is on screen. */
function Conversation() {
  const { ref, seen } = useSeen<HTMLDivElement>("0px 0px -25% 0px");
  const [at, setAt] = useState(0);
  const total = QUESTION.length + ANSWER.length;
  useEffect(() => {
    if (!seen || at >= total) return;
    if (still()) return setAt(total);
    const wait = at === QUESTION.length ? 900 : at < QUESTION.length ? 45 : 16;
    const t = setTimeout(() => setAt(at + 1), wait);
    return () => clearTimeout(t);
  }, [seen, at, total]);
  const said = Math.max(0, at - QUESTION.length);
  const done = at >= total;
  return (
    <div ref={ref} className="min-h-[27rem] rounded-2xl bg-background p-5 text-foreground sm:p-7" role="img" aria-label={`Example conversation. Question: ${QUESTION} Answer: ${ANSWER}`}>
      <p className={cn("ml-auto min-h-[2.75rem] w-fit max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-background", !seen && "invisible", at < QUESTION.length && "typing")}>{QUESTION.slice(0, at)}</p>
      <p className={cn("mt-5 max-w-[34rem] text-lg leading-relaxed", at >= QUESTION.length && !done && "typing")}>{ANSWER.slice(0, said)}</p>
      {done && (
        <div className="settle mt-5 space-y-3">
          {[["Hair oiling, part two: wash day", "Reel, Wednesday 7 PM", "instagram"], ["Why serum fails in winter", "Short, Saturday 7 PM", "youtube"]].map(([t, when, p]) => (
            <div key={t} className="flex items-center gap-3 rounded-xl border bg-card p-3.5"><PlatformIcon id={p as "instagram"} size={32} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{t}</span><span className="text-sm text-muted-foreground">{when}</span></span><span className="flex items-center gap-1 text-sm font-medium text-success"><Check className="h-4 w-4" />Planned</span></div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Landing() {
  useTitle("Reels, brand deals and payments on one screen");
  const { userId, demo, enterDemo } = useAuth();
  const { dark, toggle } = useTheme();
  const go = useNavigate();
  const [side, setSide] = useState(SIDES[0]);
  const tryDemo = (role: DemoRole) => {
    enterDemo(role);
    go("/dashboard");
  };
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="container flex h-20 items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label={dark ? "Use light colours" : "Use dark colours"}>{dark ? <Sun /> : <Moon />}</Button>
          {userId && !demo ? <Button asChild><Link to="/dashboard">Open Yukt</Link></Button> : (
            <><Button asChild variant="ghost"><Link to="/auth">Sign in</Link></Button><Button asChild className="hidden sm:inline-flex"><Link to="/auth?mode=signup">Create an account</Link></Button></>
          )}
        </div>
      </header>
      <main>
        <section className="grid items-center gap-x-14 gap-y-10 pb-20 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:pb-28 lg:pt-8 lg:pl-[max(1.25rem,calc((100vw-1240px)/2+1.25rem))]">
          <div className="settle px-5 lg:px-0">
            <h1 className="text-[clamp(2.6rem,5.4vw,4.6rem)] font-bold leading-[1.02] tracking-[-0.03em]">Your reels, brand deals and payments on one screen.</h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">Log in with Instagram or Facebook and your posts and numbers arrive by themselves. Yukt tells you what to film next, what each brand owes you, and lets your manager run it with you.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 text-base"><Link to="/auth?mode=signup">Create a free account</Link></Button>
              <Button size="lg" variant="outline" className="h-12 text-base" onClick={() => tryDemo("creator")}>Look around first</Button>
            </div>
          </div>
          <div className="relative">
            <div className="overflow-hidden lg:rounded-l-[2rem]"><Photo first id="1780504862918-4af793b70852" alt="A woman with a camera smiling in a busy market in Punjab" className="drift aspect-[4/3] w-full lg:aspect-[5/5.2] lg:max-h-[42rem]" sizes="(min-width: 1024px) 54vw, 100vw" /></div>
            <div className="rise absolute -bottom-10 left-5 w-[17rem] max-w-[calc(100%-2.5rem)] lg:-left-10 lg:bottom-14" style={{ "--delay": "700ms" } as React.CSSProperties}>
              <Slip><div className="flex items-center gap-3"><PlatformIcon id="instagram" size={34} /><div><p className="font-heading text-2xl font-semibold leading-none">1,42,500</p><p className="mt-1 text-sm text-muted-foreground">views on this week's reel</p></div></div></Slip>
            </div>
            <div className="rise absolute left-5 top-5 hidden w-[16.5rem] sm:block lg:-left-10 lg:top-10" style={{ "--delay": "1100ms" } as React.CSSProperties}>
              <Slip><p className="text-sm text-muted-foreground">Approved by the brand</p><p className="mt-0.5 font-heading text-2xl font-semibold">₹31,500 on its way</p></Slip>
            </div>
          </div>
        </section>

        <section className="container pb-20 pt-4 lg:pb-28">
          <Reveal className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <h2 className="text-[clamp(2rem,4.6vw,3.6rem)] font-bold leading-[1.08] tracking-[-0.02em]">Yukt means <span className="text-primary">joined</span>. Your views sit in Instagram, your brief in WhatsApp and your payment in somebody's inbox.</h2>
            <p className="max-w-md text-lg text-muted-foreground lg:pb-2">The word comes from Sanskrit and describes things that belong together. That is the whole idea: the creator, the brand and the manager work from the same page.</p>
          </Reveal>
        </section>

        <section className="border-y bg-card py-16 lg:py-24">
          <div className="container">
            <div role="group" aria-label="Who are you?" className="flex gap-7 overflow-x-auto border-b">
              {SIDES.map((s) => <button key={s.role} aria-pressed={s === side} onClick={() => setSide(s)} className={cn("-mb-px whitespace-nowrap border-b-[3px] pb-3 font-heading text-xl font-semibold transition-colors focus-visible:ring-inset sm:text-2xl", s === side ? "border-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>{s.tab}</button>)}
            </div>
            <div key={side.role} className="mt-10 grid grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-16 lg:grid-cols-2">
              <div className="settle">
                <h2 className="text-3xl font-bold md:text-[2.6rem]">{side.title}</h2>
                <p className="mt-4 max-w-lg text-lg text-muted-foreground">{side.text}</p>
                <ul className="mt-6 max-w-lg divide-y border-y">{side.points.map((p) => <li key={p} className="py-3.5">{p}</li>)}</ul>
                <Button size="lg" variant="outline" className="mt-7 h-12 text-base" onClick={() => tryDemo(side.role)}>Try it as a {side.role}<ArrowRight /></Button>
              </div>
              <div className="fade relative pb-28 lg:pl-16">
                <Photo id={side.photo} alt={side.alt} className={cn("aspect-[4/3.6] w-full rounded-2xl", side.role === "manager" && "object-right")} />
                <Slip className="rise absolute bottom-0 left-4 right-4 sm:left-auto sm:right-6 sm:w-[19rem] lg:left-0 lg:right-auto">{side.card}<p className="mt-2 text-xs text-muted-foreground">Example figures</p></Slip>
              </div>
            </div>
          </div>
        </section>

        <section className="container py-16 lg:py-28">
          <Reveal><h2 className="max-w-3xl text-3xl font-bold md:text-5xl">Log in once. Never type a view count again.</h2></Reveal>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([when, what], i) => <li key={when}><Reveal delay={i * 110} className="border-t-2 border-foreground pt-4"><h3 className="text-xl font-semibold">{when}</h3><p className="mt-2 text-muted-foreground">{what}</p></Reveal></li>)}
          </ol>
        </section>

        <section className="bg-foreground py-16 text-background dark:bg-card dark:text-foreground lg:py-28">
          <div className="container grid gap-x-16 grid-cols-[minmax(0,1fr)] gap-y-12 lg:grid-cols-[1fr_1.15fr] lg:items-center">
            <Reveal>
              <h2 className="text-3xl font-bold md:text-5xl">An assistant that already knows your numbers.</h2>
              <p className="mt-5 max-w-md text-lg opacity-80">Ask it anything about your account and it answers from your numbers. Agree with it and the posts go on your calendar.</p>
              <ul className="mt-8 max-w-md divide-y border-y border-white/20 [&>*]:border-white/20">
                {["Writes in Hinglish, Hindi or English", "Turns one idea into hooks, a shot list and a caption", "Checks a paid post against the brand's rules before it goes out", "Picks three posts worth making each day you log in"].map((x) => <li key={x} className="py-3">{x}</li>)}
              </ul>
            </Reveal>
            <div><Conversation /><p className="mt-3 text-sm opacity-70">An example conversation.</p></div>
          </div>
        </section>

        <section className="container grid grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-10 py-16 lg:grid-cols-[1fr_1.25fr] lg:py-28">
          <Reveal className="overflow-hidden rounded-2xl"><Photo id="1739722275318-bd52d0c135fd" alt="A phone on a stabiliser filming a plate of food" className="aspect-[4/3] w-full lg:aspect-[4/4.6]" /></Reveal>
          <div>
            <Reveal><h2 className="text-3xl font-bold md:text-5xl">Small jobs that do themselves</h2></Reveal>
            <ul className="mt-8 divide-y border-y">
              {JOBS.map(([when, then], i) => <li key={when}><Reveal delay={i * 70} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-2"><span className="font-medium">{when}</span><span className="text-muted-foreground">{then}</span></Reveal></li>)}
            </ul>
          </div>
        </section>

        <section className="relative isolate overflow-hidden bg-black text-white">
          <Photo id="1791821055610-8ebca3c43a66" alt="" sizes="100vw" className="absolute inset-0 -z-10 h-full w-full opacity-45" />
          <div className="container py-24 lg:py-40">
            <Reveal><h2 className="max-w-3xl text-4xl font-bold tracking-[-0.02em] md:text-6xl">Spend the evening filming, not following up.</h2>
              <div className="mt-8 flex flex-wrap gap-3"><Button asChild size="lg" className="h-12 text-base"><Link to="/auth?mode=signup">Create a free account</Link></Button><Button size="lg" variant="outline" className="h-12 border-white/60 bg-transparent text-base text-white hover:bg-white hover:text-black" onClick={() => tryDemo("manager")}>See the manager's view</Button></div>
            </Reveal>
          </div>
        </section>
      </main>
      <footer className="container space-y-4 py-8 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center justify-between gap-4"><Logo /><Link className="rounded hover:underline" to="/privacy">Privacy</Link></div>
        <p>Figures on this page are examples. Photos from Unsplash by {CREDITS.map(([name, id], i) => <span key={id}>{i > 0 && ", "}<a className="rounded underline underline-offset-2 hover:text-foreground" href={`https://unsplash.com/photos/${id}?utm_source=yukt&utm_medium=referral`} target="_blank" rel="noreferrer">{name}</a></span>)}. The people shown are not Yukt members.</p>
      </footer>
    </div>
  );
}
