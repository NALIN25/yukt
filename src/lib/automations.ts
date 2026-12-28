import { useAuth } from "@/contexts/AuthContext";
import { useList } from "./store";

/** Automations a person can switch off. The daily job in the database reads the same names. */
export const AUTOMATIONS = [
  { id: "plan", when: "You open Yukt for the first time in a day", then: "AI reads your latest numbers and picks three posts worth making this week" },
  { id: "refresh", when: "You come back to Yukt", then: "Your connected accounts update without a click" },
  { id: "post", when: "A post is planned for today", then: "You get a reminder at 8 in the morning" },
  { id: "breakout", when: "A new post passes twice your usual views", then: "You hear about it while a follow-up can still ride on it" },
  { id: "deadline", when: "A brand deadline is two days away", then: "You get a reminder with the contract" },
  { id: "approval", when: "Work waits two days for your review", then: "You get a nudge, so the creator is not left hanging" },
] as const;
export type AutomationId = (typeof AUTOMATIONS)[number]["id"];

/** What this person has switched off. Everything is on until they say otherwise. */
export function useOff() {
  const { userId } = useAuth();
  const { rows, loading } = useList("automation_settings", { eq: { user_id: userId } });
  return { off: rows[0]?.switched_off ?? [], ready: !loading };
}
