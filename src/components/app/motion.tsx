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
