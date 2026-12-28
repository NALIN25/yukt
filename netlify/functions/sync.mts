import type { Config } from "@netlify/functions";
import type { StoredAccount } from "../lib/platforms";
import { handle, requireUser, serverRpc } from "../lib/server";
import { syncAccount } from "../lib/sync";

/** "Sync now" for the signed-in person's own accounts. */
export default handle(async (req: Request) => {
  const accounts = await serverRpc<StoredAccount[]>("server_accounts", { owner: await requireUser(req) });
  const results = await Promise.all(accounts.map(syncAccount));
  return Response.json({ synced: results.filter(Boolean).length, failed: results.filter((r) => !r).length });
});

export const config: Config = {
  path: "/api/sync",
  method: "POST",
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
