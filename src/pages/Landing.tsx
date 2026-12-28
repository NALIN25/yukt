import { Moon, Sun } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Logo, PlatformIcon, useTitle } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import type { DemoRole } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import type { PlatformId } from "@/lib/types";

const ENDS: { id: PlatformId; y: number; tone: string }[] = [
  { id: "instagram", y: 40, tone: "stroke-primary" }, { id: "youtube", y: 120, tone: "stroke-primary" }, { id: "facebook", y: 200, tone: "stroke-marigold" },
  { id: "whatsapp", y: 280, tone: "stroke-peacock" }, { id: "linkedin", y: 360, tone: "stroke-peacock" },
];

/** Every platform is a strand. They join into one line, which is what the name means. */
function Strands() {
  return (
    <div className="relative mx-auto aspect-[520/400] w-full max-w-[520px]" role="img" aria-label="Instagram, YouTube, Facebook, WhatsApp and LinkedIn joining into Yukt">
      <svg viewBox="0 0 520 400" className="absolute inset-0 h-full w-full" fill="none" strokeWidth="6" strokeLinecap="round" aria-hidden>
        {ENDS.map((e, i) => (
          <path key={e.id} pathLength={1} className={`strand ${e.tone}`} style={{ animationDelay: `${i * 0.09}s` }} d={`M60 ${e.y} C 210 ${e.y}, 210 ${184 + i * 8}, 350 ${184 + i * 8} L 420 ${184 + i * 8}`} />
        ))}
      </svg>
      {ENDS.map((e) => <div key={e.id} className="absolute -translate-y-1/2" style={{ left: 0, top: `${e.y / 4}%`, width: "12.5%" }}><PlatformIcon id={e.id} size={52} className="!h-auto !w-full aspect-square rounded-2xl ring-4 ring-background" /></div>)}
      <div className="absolute right-0 top-1/2 grid aspect-square w-[25%] -translate-y-1/2 place-items-center rounded-3xl bg-foreground text-background ring-4 ring-background"><span className="font-heading text-xl font-bold sm:text-3xl">Yukt</span></div>
    </div>
  );
}

const SIDES = [
  { name: "Creators", tone: "border-primary", points: ["See reels, shorts and videos from every platform in one report", "Know what each month earned: brand deals, ads, affiliate", "Apply to paid campaigns and send work for approval"] },
  { name: "Brands", tone: "border-peacock", points: ["Search creators and managers by niche, reach, language and budget", "Post a campaign, compare applications, choose who to work with", "Send contracts with clear steps, and approve each one"] },
  { name: "Social media managers", tone: "border-marigold", points: ["Offer your services, or get invited to a team", "Run several people's accounts and switch in one click", "Get the access you need and nothing more"] },
];
const TOOLS = [
  ["Script writer", "Rewrites a dry brief in English, Hindi or Hinglish, with a stronger opening."], ["Ideas from your numbers", "Looks at what already worked for you and suggests what to film next."],
  ["Captions and hashtags", "Three options sized for the platform you are posting on."], ["One video, every platform", "Turns a script into versions for Reels, Shorts, LinkedIn and WhatsApp."],
  ["Pre-post check", "Compares a paid post with the brand's rules and the #ad disclosure."], ["Ask anything", "Press ⌘K and ask about your own accounts in plain words."],
];

export default function Landing() {
  useTitle("Creators, brands and managers in one place");
  const { userId, demo, enterDemo } = useAuth();
  const { dark, toggle } = useTheme();
  const go = useNavigate();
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
        <section className="container grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pb-28 lg:pt-16">
          <div>
            <h1 className="text-[clamp(2.5rem,6.2vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.03em]">Every platform, every deal, joined up.</h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">Yukt is where creators, brands and social media managers find each other and work together, with content, analytics and income from every platform in one place.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 text-base"><Link to="/auth?mode=signup">Create a free account</Link></Button>
              <Button size="lg" variant="outline" className="h-12 text-base" onClick={() => tryDemo("creator")}>Try the demo</Button>
            </div>
            <p className="mt-6 text-sm text-muted-foreground"><span lang="sa" className="font-medium text-foreground">युक्त</span> (yukt) is Sanskrit for joined.</p>
          </div>
          <Strands />
        </section>

        <section className="border-y bg-card py-16 lg:py-24">
          <div className="container">
            <h2 className="max-w-2xl text-3xl font-bold md:text-4xl">Three sides of the same work</h2>
            <div className="mt-10 grid gap-10 md:grid-cols-3">
              {SIDES.map((s) => (
                <div key={s.name} className={`border-t-4 pt-5 ${s.tone}`}>
                  <h3 className="text-xl font-semibold">{s.name}</h3>
                  <ul className="mt-4 space-y-3 text-muted-foreground">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
                </div>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => tryDemo("creator")}>See the creator demo</Button><Button variant="outline" onClick={() => tryDemo("brand")}>See the brand demo</Button>
            </div>
          </div>
        </section>

        <section className="container grid gap-10 py-16 lg:grid-cols-[1fr_1.6fr] lg:py-24">
          <div>
            <h2 className="text-3xl font-bold md:text-4xl">AI that has seen your numbers</h2>
            <p className="mt-4 max-w-md text-muted-foreground">Write faster and post smarter. Every tool works from your own content and says when it does not know something.</p>
          </div>
          <dl className="grid gap-x-10 sm:grid-cols-2">
            {TOOLS.map(([name, text]) => <div key={name} className="border-t py-5"><dt className="font-heading text-lg font-semibold">{name}</dt><dd className="mt-1 text-muted-foreground">{text}</dd></div>)}
          </dl>
        </section>

        <section className="bg-foreground py-16 text-background lg:py-20">
          <div className="container flex flex-wrap items-center justify-between gap-8">
            <div><h2 className="text-3xl font-bold md:text-4xl">Bring your platforms together</h2><p className="mt-3 max-w-lg opacity-80">Start with your handles. Connect Instagram, Facebook and YouTube for automatic numbers when you are ready.</p></div>
            <Button asChild size="lg" className="h-12 text-base"><Link to="/auth?mode=signup">Create a free account</Link></Button>
          </div>
        </section>
      </main>
      <footer className="container flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted-foreground"><Logo /><Link className="rounded hover:underline" to="/privacy">Privacy</Link></footer>
    </div>
  );
}
