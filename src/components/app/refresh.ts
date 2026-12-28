import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/ai";
import { useOff } from "@/lib/automations";
import { useList } from "@/lib/store";

const STALE = 15 * 60_000;
/** Opening Yukt, or coming back to its tab, pulls fresh numbers when the last ones are over 15 minutes old. */
export function useRefreshOnVisit() {
  const { userId, demo } = useAuth();
  const { off, ready } = useOff();
  const { rows } = useList("social_accounts", { eq: { user_id: userId, source: "api" } }, !demo);
  const last = useRef(0);
  const skip = !!demo || !ready || off.includes("refresh");
  useEffect(() => {
    if (skip) return;
    const refresh = () => {
      const old = rows.some((a) => !a.last_synced_at || Date.now() - Date.parse(a.last_synced_at) > STALE);
      if (document.hidden || !old || Date.now() - last.current < STALE) return;
      last.current = Date.now();
      // Quiet on purpose: the Accounts page shows any account that could not be updated. New rows arrive live.
      void api("/api/sync").catch(() => {});
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [rows, skip]);
}
