import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True once the element has been on screen. */
export function useSeen<T extends Element>(margin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || !("IntersectionObserver" in window)) return setSeen(true);
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setSeen(true);
      watch.disconnect();
    }, { rootMargin: margin });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [margin]);
  return { ref, seen };
}

/** Fades and lifts its content in the first time it is scrolled to. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return <div ref={ref} className={cn("reveal", seen && "is-seen", className)} style={{ "--delay": `${delay}ms` } as CSSProperties}>{children}</div>;
}

/** Counts up to a figure once. The final figure is what screen readers get. */
export function CountUp({ to, format }: { to: number; format: (n: number) => string }) {
  const { ref, seen } = useSeen<HTMLSpanElement>("0px");
  const [now, setNow] = useState(() => (still() ? to : 0));
  const from = useRef(now);
  useEffect(() => {
    if (!seen) return;
    if (still()) return setNow(to);
    const start = performance.now();
    const begin = from.current;
    let frame = requestAnimationFrame(function step(t) {
      const p = Math.min(1, Math.max(0, (t - start) / 700));
      const value = begin + (to - begin) * (1 - (1 - p) ** 3);
      from.current = value;
      setNow(value);
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to, seen]);
  return <span ref={ref}><span aria-hidden>{format(now)}</span><span className="sr-only">{format(to)}</span></span>;
}
