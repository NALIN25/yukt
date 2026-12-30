import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const c = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;
const pair = (name: string) => ({ DEFAULT: c(name), foreground: c(`${name}-foreground`) });

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1240px" } },
    extend: {
      fontFamily: {
        heading: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
        body: ['"Instrument Sans Variable"', "system-ui", "sans-serif"],
      },
      colors: {
        border: c("border"), input: c("input"), ring: c("ring"), background: c("background"), foreground: c("foreground"),
        primary: pair("primary"), secondary: pair("secondary"), muted: pair("muted"), accent: pair("accent"),
        destructive: pair("destructive"), card: pair("card"), popover: pair("popover"),
        brand: c("brand"), peacock: c("peacock"), marigold: c("marigold"), success: c("success"), warning: c("warning"),
      },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: { "accordion-down": "accordion-down 0.2s ease-out", "accordion-up": "accordion-up 0.2s ease-out" },
    },
  },
  plugins: [animate],
} satisfies Config;
