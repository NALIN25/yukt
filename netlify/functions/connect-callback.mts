import type { Config, Context } from "@netlify/functions";
import { isConfigured, platforms, type StoredAccount } from "../lib/platforms";
import { HttpError, readState, serverRpc } from "../lib/server";
import { syncAccount } from "../lib/sync";

/** The platform sends the person back here with a one-time code. */
export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const name = context.params.platform;
  const back = (params: Record<string, string>) => {
    const to = `/dashboard/accounts?${new URLSearchParams(params)}`;
    return new Response(null, { status: 302, headers: { Location: to, "Set-Cookie": "yukt_oauth=; Path=/api/connect; Max-Age=0" } });
  };
  try {
    if (!isConfigured(name)) throw new HttpError(409, "This platform is not set up yet.");
    const code = url.searchParams.get("code");
    if (!code) return back({ error: "You cancelled the connection." });
    const userId = readState(url.searchParams.get("state") || "", name, context.cookies.get("yukt_oauth"));
    const found = await platforms[name].connect(code, `${url.origin}${url.pathname}`);
    if (!found.length) return back({ error: name === "meta" ? "That login shared no professional Instagram account or Facebook Page." : "No channel or page was found on that login." });
    for (const c of found) {
      await serverRpc("server_save_account", {
        owner: userId, p_platform: c.platform ?? name, p_external_id: c.externalId, p_handle: c.handle, p_url: c.url,
        p_followers: c.followers, p_access_token: c.accessToken, p_refresh_token: c.refreshToken ?? null, p_expires_at: c.expiresAt ?? null,
      });
    }
    const accounts = await serverRpc<StoredAccount[]>("server_accounts", { owner: userId });
    context.waitUntil(Promise.all(accounts.filter((a) => found.some((c) => c.externalId === a.external_id)).map(syncAccount)));
    return back({ connected: name });
  } catch (e) {
    console.error(`connect ${name}:`, e instanceof Error ? e.message : e);
    return back({ error: e instanceof HttpError ? e.message : "The connection did not go through. Try again." });
  }
};

export const config: Config = { path: "/api/connect/:platform/callback", method: "GET" };
