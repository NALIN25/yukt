/** 1,284 · 12.9K · 4.2L · 1.3Cr, the way Indian audiences read large numbers. */
export function compact(n: number): string {
  const abs = Math.abs(n);
  const cut = (v: number, unit: string) => `${Number(v.toFixed(1))}${unit}`;
  if (abs >= 1e7) return cut(n / 1e7, "Cr");
  if (abs >= 1e5) return cut(n / 1e5, "L");
  if (abs >= 1e4) return cut(n / 1e3, "K");
  return Math.round(n).toLocaleString("en-IN");
}
export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const inrShort = (n: number) => `₹${compact(n)}`;
export const percent = (n: number) => `${n.toFixed(1)}%`;

const day = 86_400_000;
export const shortDate = (d: string | Date) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const longDate = (d: string | Date) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
export const clock = (d: string | Date) => new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export function ago(d: string): string {
  const s = (Date.now() - Date.parse(d)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)} d ago`;
  return shortDate(d);
}
export function due(d: string): string {
  const start = (x: number) => new Date(x).setHours(0, 0, 0, 0);
  const days = Math.round((start(Date.parse(d)) - start(Date.now())) / day);
  if (days < 0) return `${-days} ${days === -1 ? "day" : "days"} late`;
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return days <= 14 ? `in ${days} days` : shortDate(d);
}
/** Local value for <input type="date"> and <input type="datetime-local">. */
export function forInput(d: string | null, withTime = false): string {
  if (!d) return "";
  const t = new Date(d);
  return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, withTime ? 16 : 10);
}
/** Only http(s) addresses become links; a bare domain gets https. */
export function cleanUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
