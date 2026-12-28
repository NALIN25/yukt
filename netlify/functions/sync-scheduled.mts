import type { Config } from "@netlify/functions";
import type { StoredAccount } from "../lib/platforms";
import { env, serverRpc } from "../lib/server";
import { syncAccount } from "../lib/sync";

/** Refresh accounts, longest-waiting first, inside the 30 second limit for scheduled functions. */
export default async () => {
  if (!env("YUKT_SERVER_SECRET")) return;
  const stopAt = Date.now() + 18_000;
  const accounts = await serverRpc<StoredAccount[]>("server_accounts", {});
  while (accounts.length && Date.now() < stopAt) await Promise.all(accounts.splice(0, 5).map(syncAccount));
};

// 00:30, 06:30, 12:30 and 18:30 UTC, which is 6 AM, noon, 6 PM and midnight in India.
export const config: Config = { schedule: "30 0,6,12,18 * * *" };
