import { serverRpc } from "./server";
import { platforms, type StoredAccount } from "./platforms";

/** Pull the latest numbers for one account. Failures are stored so the owner can see them. */
export async function syncAccount(a: StoredAccount): Promise<boolean> {
  const save = (fields: Record<string, unknown>) =>
    serverRpc("server_save_sync", {
      account: a.id, p_followers: null, p_items: null, p_revenue: null, p_access_token: null, p_expires_at: null, p_error: null, ...fields,
    });
  try {
    const r = await platforms[a.platform].sync!(a);
    await save({ p_followers: r.followers, p_items: r.items, p_revenue: r.revenue ?? null, p_access_token: r.accessToken ?? null, p_expires_at: r.expiresAt ?? null });
    return true;
  } catch (e) {
    console.error(`sync ${a.platform} ${a.id}:`, e instanceof Error ? e.message : e);
    await save({ p_error: e instanceof Error ? e.message : "Sync failed" });
    return false;
  }
}
