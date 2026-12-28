import { ArrowDownRight, ArrowUpRight, Loader2, type LucideIcon } from "lucide-react";
import { Component, useEffect, useId, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { initials } from "@/lib/format";
import { LOGOS } from "@/lib/logos";
import { PLATFORMS } from "@/lib/platforms";
import type { PlatformId, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CountUp } from "./motion";

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Yukt`;
  }, [title]);
}

export function Mark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" strokeWidth="5" strokeLinecap="round" aria-hidden>
      <path d="M6 5c0 7 10 6 10 14" className="stroke-primary" />
      <path d="M26 5c0 7-10 6-10 14" className="stroke-peacock" />
      <path d="M16 19v8" className="stroke-marigold" />
    </svg>
  );
}
export const Logo = ({ to = "/" }: { to?: string }) => (
  <Link to={to} className="inline-flex items-center gap-2 rounded-md font-heading text-xl font-bold tracking-tight">
    <Mark /> Yukt
  </Link>
);

export function PlatformIcon({ id, size = 28, className }: { id: PlatformId; size?: number; className?: string }) {
  const p = PLATFORMS[id];
  const logo = LOGOS[id];
  return (
    <span
      role="img" aria-label={p.name} title={p.name}
      className={cn("inline-grid shrink-0 place-items-center rounded-lg font-heading font-bold text-white", className)}
      style={{ background: p.color, width: size, height: size, fontSize: size * 0.44 }}
    >
      {logo ? <svg viewBox={`0 0 ${logo[0]} ${logo[1]}`} fill="currentColor" className="h-[58%] w-[58%]" aria-hidden><path d={logo[2]} /></svg> : "•"}
    </span>
  );
}

export function Face({ person, size = 40 }: { person?: Pick<Profile, "name" | "avatar_url" | "role"> | null; size?: number }) {
  const tone = person?.role === "brand" ? "bg-peacock/15 text-peacock" : person?.role === "manager" ? "bg-marigold/20 text-warning" : "bg-primary/10 text-primary";
  const style = { width: size, height: size, fontSize: size * 0.36 };
  return person?.avatar_url ? (
    <img src={person.avatar_url} alt="" referrerPolicy="no-referrer" style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden style={style} className={cn("grid shrink-0 place-items-center rounded-full font-heading font-semibold", tone)}>{initials(person?.name || "?")}</span>
  );
}

export function PageHeader({ title, children, note }: { title: string; note?: ReactNode; children?: ReactNode }) {
  useTitle(title);
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-[1.75rem] font-bold">{title}</h1>
        {note && <p className="mt-1 text-muted-foreground">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Panel({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("panel min-w-0 p-5", className)}>
      {title && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ icon: Icon, title, children, action }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      {Icon && <Icon className="mb-3 h-6 w-6 text-muted-foreground" aria-hidden />}
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-md text-muted-foreground">{children}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
export const Loading = ({ label = "Loading" }: { label?: string }) => (
  <div role="status" className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {label}
  </div>
);
export const Problem = ({ error }: { error: unknown }) => (
  <Empty title="This did not load" action={<Button variant="outline" onClick={() => location.reload()}>Reload the page</Button>}>
    {error instanceof Error ? error.message : "Check your connection and try again."}
  </Empty>
);

/** Change against the period before, with a word as well as an arrow. */
export function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-sm text-muted-foreground">No earlier period to compare</span>;
  if (Math.abs(value) < 0.5) return <span className="text-sm text-muted-foreground">Same as the period before</span>;
  const up = value > 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <span className={cn("inline-flex items-center font-medium", up ? "text-success" : "text-destructive")}>
        <Arrow className="h-3.5 w-3.5" aria-hidden />{Math.abs(value) > 999 ? "over 999" : Math.abs(value).toFixed(0)}%
      </span>
      {up ? "up" : "down"} on the period before
    </span>
  );
}
/** Pass a number with its format to have it count up. */
export function Stat({ label, value, format, children }: { label: string; value: ReactNode; format?: (n: number) => string; children?: ReactNode }) {
  return (
    <div className="min-w-0 px-4 py-4 sm:px-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-heading text-[1.7rem] font-semibold leading-tight tabular-nums">{format && typeof value === "number" ? <CountUp to={value} format={format} /> : value}</dd>
      {children && <dd className="mt-1">{children}</dd>}
    </div>
  );
}
/** Figures sit in one ruled strip instead of separate cards. */
export const Stats = ({ children }: { children: ReactNode }) => (
  <dl className="panel grid grid-cols-2 overflow-hidden xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none [&>*]:border-border max-xl:[&>*:nth-child(even)]:border-l max-xl:[&>*:nth-child(n+3)]:border-t xl:[&>*+*]:border-l">{children}</dl>
);

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: NoInfer<T>) => void; options: [NoInfer<T>, ReactNode][]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg bg-muted p-1">
      {options.map(([v, name]) => (
        <button
          key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={cn("min-h-8 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-inset", v === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
export function Choices({ value, onChange, options, max }: { value: string[]; onChange: (v: string[]) => void; options: string[]; max?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button
            key={o} type="button" aria-pressed={on} disabled={!on && !!max && value.length >= max}
            onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={cn("min-h-9 rounded-full border px-3.5 text-sm transition-colors disabled:opacity-40", on ? "border-primary bg-primary/10 font-medium text-primary" : "hover:bg-accent")}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}
export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
type Tone = "neutral" | "good" | "wait" | "bad" | "brand";
const tones: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground", good: "bg-success/10 text-success", wait: "bg-marigold/20 text-warning", bad: "bg-destructive/10 text-destructive", brand: "bg-primary/10 text-primary",
};
export const Tag = ({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) => <span className={cn("chip", tones[tone])}>{children}</span>;

export function Modal({ open, onClose, title, note, children, wide }: { open: boolean; onClose: () => void; title: string; note?: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn("max-h-[90dvh] overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription className={note ? "" : "sr-only"}>{note || title}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export const Submit = ({ busy, children, ...rest }: { busy?: boolean; children: ReactNode } & React.ComponentProps<typeof Button>) => (
  <Button type="submit" disabled={busy} {...rest}>{busy && <Loader2 className="animate-spin" aria-hidden />}{children}</Button>
);

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(e: Error) {
    // After a new release, an open tab can ask for a page file that is gone. Reload once to pick up the new one.
    if (/dynamically imported|module script/i.test(e.message) && !sessionStorage.getItem("yukt-reloaded")) {
      sessionStorage.setItem("yukt-reloaded", "1");
      location.reload();
    }
  }
  render() {
    return this.state.failed ? <Problem error={new Error("Something broke on this page.")} /> : this.props.children;
  }
}
