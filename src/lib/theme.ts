import { useEffect, useState } from "react";

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const seen = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    seen.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => seen.disconnect();
  }, []);
  const toggle = () => {
    const next = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("yukt-theme", next ? "dark" : "light");
    } catch {
      // Private windows can refuse storage. The choice then lasts until the page closes.
    }
  };
  return { dark, toggle };
}
