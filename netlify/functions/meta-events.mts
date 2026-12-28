import { createHmac, timingSafeEqual } from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import type { StoredAccount } from "../lib/platforms";
import { env, serverRpc } from "../lib/server";
import { syncAccount } from "../lib/sync";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Meta calls this when something happens on a connected Instagram account, and we refresh that account. */
export default async (req: Request, context: Context) => {
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams;
    const expected = env("META_VERIFY_TOKEN");
    const ok = q.get("hub.mode") === "subscribe" && !!expected && same(q.get("hub.verify_token") || "", expected);
    return ok ? new Response(q.get("hub.challenge")) : new Response("Not allowed", { status: 403 });
  }
  const body = await req.text();
  const signature = `sha256=${createHmac("sha256", env("META_APP_SECRET")).update(body).digest("hex")}`;
  if (!env("META_APP_SECRET") || !same(req.headers.get("x-hub-signature-256") || "", signature)) return new Response("Not allowed", { status: 403 });

  const event = JSON.parse(body) as { object?: string; entry?: { id: string }[] };
  if (event.object === "instagram") {
    const ids = [...new Set((event.entry || []).map((e) => e.id))].slice(0, 10);
    // Answer Meta at once and do the slower work after.
    context.waitUntil(Promise.all(ids.map(async (id) => {
      const accounts = await serverRpc<StoredAccount[]>("server_account_to_refresh", { p_platform: "instagram", p_external_id: id });
      await Promise.all(accounts.map(syncAccount));
    })).catch((e) => console.error("meta event:", e instanceof Error ? e.message : e)));
  }
  return new Response("OK");
};

export const config: Config = { path: "/api/meta/events", method: ["GET", "POST"] };
