import { env, HttpError } from "./server";

export interface Connection {
  /** Set when one login brings accounts from several platforms. */
  platform?: "instagram" | "facebook";
  externalId: string;
  handle: string;
  url: string | null;
  followers: number;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
}
export interface Item {
  external_id: string;
  kind: "reel" | "short" | "video" | "post" | "story";
  title: string;
  caption?: string;
  url?: string;
  thumbnail_url?: string;
  published_at: string;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  watch_minutes?: number;
  revenue?: number;
}
export interface SyncResult {
  followers: number;
  items: Item[];
  revenue?: { amount: number; received_on: string }[];
  accessToken?: string;
  expiresAt?: string;
}
export interface StoredAccount {
  id: string;
  user_id: string;
  platform: string;
  external_id: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
}
interface Platform {
  idKey: string;
  secretKey: string;
  /** Any other setting this login needs. */
  extraKey?: string;
  authorizeUrl(redirect: string, state: string): string;
  /** One sign-in can bring several accounts: a person may run many Facebook Pages. */
  connect(code: string, redirect: string): Promise<Connection[]>;
  /** Absent for a login that only creates accounts of other platforms. */
  sync?(a: StoredAccount): Promise<SyncResult>;
}

// The platform APIs return loosely shaped JSON; only the fields used below are read.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

const META = "v27.0";
/** Kept beside the token to say which login made it, because the two use different addresses. */
const VIA_META = "meta-login";
const VIA_INSTAGRAM = "instagram-login";
const inSeconds = (s?: number) => (s ? new Date(Date.now() + s * 1000).toISOString() : undefined);
const firstLine = (s: string | undefined, fallback: string) => (s || "").split("\n")[0].trim().slice(0, 200) || fallback;
const query = (params: Record<string, string>) => new URLSearchParams(params).toString();

async function call(url: string, init?: RequestInit): Promise<Json> {
  const res = await fetch(url, init);
  const body: Json = await res.json().catch(() => ({}));
  if (!res.ok || body.error || body.error_type) {
    // Meta's code 190 and Google's invalid_grant both mean the person has to sign in again.
    if (body.error?.code === 190 || body.error === "invalid_grant") throw new HttpError(401, "The login has ended. Connect again to keep the numbers fresh.");
    const reason = body.error?.message || body.error_description || body.error_message || body.error || `HTTP ${res.status}`;
    throw new HttpError(502, String(typeof reason === "string" ? reason : "The platform refused the request"));
  }
  return body;
}
const get = (base: string, params: Record<string, string>, token?: string) =>
  call(`${base}?${query(params)}`, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
const post = (url: string, form: Record<string, string>) => call(url, { method: "POST", body: new URLSearchParams(form) });

const seconds = (iso: string) => {
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? +(m[1] || 0) * 86400 + +(m[2] || 0) * 3600 + +(m[3] || 0) * 60 + +(m[4] || 0) : 0;
};

const youtube: Platform = {
  idKey: "GOOGLE_CLIENT_ID",
  secretKey: "GOOGLE_CLIENT_SECRET",
  authorizeUrl: (redirect, state) =>
    `https://accounts.google.com/o/oauth2/v2/auth?${query({
      client_id: env("GOOGLE_CLIENT_ID"),
      redirect_uri: redirect,
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      state,
      scope: ["youtube.readonly", "yt-analytics.readonly", "yt-analytics-monetary.readonly"]
        .map((s) => `https://www.googleapis.com/auth/${s}`)
        .join(" "),
    })}`,
  async connect(code, redirect) {
    const t = await post("https://oauth2.googleapis.com/token", {
      client_id: env("GOOGLE_CLIENT_ID"),
      client_secret: env("GOOGLE_CLIENT_SECRET"),
      grant_type: "authorization_code",
      redirect_uri: redirect,
      code,
    });
    const { items = [] } = await get("https://www.googleapis.com/youtube/v3/channels", { part: "snippet,statistics", mine: "true" }, t.access_token);
    return items.map((c: Json) => ({
      externalId: c.id,
      handle: c.snippet.customUrl || c.snippet.title,
      url: `https://www.youtube.com/channel/${c.id}`,
      followers: Number(c.statistics.subscriberCount || 0),
      accessToken: t.access_token,
      refreshToken: t.refresh_token,
      expiresAt: inSeconds(t.expires_in),
    }));
  },
  async sync(a) {
    let token = a.access_token;
    let expiresAt: string | undefined;
    if (a.refresh_token && (!a.expires_at || Date.parse(a.expires_at) < Date.now() + 60_000)) {
      const t = await post("https://oauth2.googleapis.com/token", {
        client_id: env("GOOGLE_CLIENT_ID"),
        client_secret: env("GOOGLE_CLIENT_SECRET"),
        grant_type: "refresh_token",
        refresh_token: a.refresh_token,
      });
      token = t.access_token;
      expiresAt = inSeconds(t.expires_in);
    }
    const api = "https://www.googleapis.com/youtube/v3";
    const { items: [channel] = [] } = await get(`${api}/channels`, { part: "statistics,contentDetails", id: a.external_id }, token);
    if (!channel) throw new HttpError(502, "YouTube channel not found");
    const uploads = await get(`${api}/playlistItems`, {
      part: "contentDetails",
      playlistId: channel.contentDetails.relatedPlaylists.uploads,
      maxResults: "50",
    }, token).catch(() => ({ items: [] })); // a channel with no uploads has no playlist
    const ids = uploads.items.map((i: Json) => i.contentDetails.videoId).join(",");
    const videos = ids ? (await get(`${api}/videos`, { part: "snippet,statistics,contentDetails", id: ids }, token)).items : [];

    const today = new Date().toISOString().slice(0, 10);
    const report = (params: Record<string, string>) =>
      get("https://youtubeanalytics.googleapis.com/v2/reports", { ids: "channel==MINE", endDate: today, currency: "INR", ...params }, token);
    // Revenue exists only for channels in the Partner Program, so a refusal here is normal.
    const perVideo = (metrics: string) =>
      report({ startDate: "2005-02-14", dimensions: "video", metrics: `views,${metrics}`, sort: "-views", maxResults: "200" });
    const detail = await perVideo("estimatedMinutesWatched,shares,estimatedRevenue")
      .catch(() => perVideo("estimatedMinutesWatched,shares"))
      .catch(() => ({ rows: [] }));
    const byVideo = new Map<string, number[]>((detail.rows || []).map((r: Json) => [r[0], r.slice(1)]));

    const from = new Date();
    from.setUTCDate(1);
    from.setUTCMonth(from.getUTCMonth() - 11);
    const daily = await report({ startDate: from.toISOString().slice(0, 10), dimensions: "day", metrics: "estimatedRevenue" }).catch(() => ({ rows: [] }));
    const months = new Map<string, number>();
    for (const [day, amount] of daily.rows || []) {
      const month = `${day.slice(0, 7)}-01`;
      months.set(month, (months.get(month) || 0) + amount);
    }
    return {
      followers: Number(channel.statistics.subscriberCount || 0),
      accessToken: expiresAt && token,
      expiresAt,
      revenue: [...months].map(([received_on, amount]) => ({ received_on, amount: Math.round(amount * 100) / 100 })),
      items: videos.map((v: Json): Item => {
        const [, minutes, shares, revenue] = byVideo.get(v.id) || [];
        const length = seconds(v.contentDetails.duration);
        return {
          external_id: v.id,
          kind: length > 0 && length <= 60 ? "short" : "video",
          title: v.snippet.title,
          caption: v.snippet.description?.slice(0, 2000),
          url: `https://www.youtube.com/watch?v=${v.id}`,
          thumbnail_url: v.snippet.thumbnails?.medium?.url,
          published_at: v.snippet.publishedAt,
          views: Number(v.statistics.viewCount || 0),
          likes: Number(v.statistics.likeCount || 0),
          comments: Number(v.statistics.commentCount || 0),
          shares: shares || 0,
          watch_minutes: minutes === undefined ? undefined : Math.round(minutes),
          revenue,
        };
      }),
    };
  },
};

const instagram: Platform = {
  idKey: "INSTAGRAM_APP_ID",
  secretKey: "INSTAGRAM_APP_SECRET",
  authorizeUrl: (redirect, state) =>
    `https://www.instagram.com/oauth/authorize?${query({
      client_id: env("INSTAGRAM_APP_ID"),
      redirect_uri: redirect,
      response_type: "code",
      scope: "instagram_business_basic,instagram_business_manage_insights",
      state,
    })}`,
  async connect(code, redirect) {
    const short = await post("https://api.instagram.com/oauth/access_token", {
      client_id: env("INSTAGRAM_APP_ID"),
      client_secret: env("INSTAGRAM_APP_SECRET"),
      grant_type: "authorization_code",
      redirect_uri: redirect,
      code,
    });
    const shortToken = short.data?.[0]?.access_token || short.access_token;
    const long = await get("https://graph.instagram.com/access_token", {
      grant_type: "ig_exchange_token",
      client_secret: env("INSTAGRAM_APP_SECRET"),
      access_token: shortToken,
    });
    const me = await get(`https://graph.instagram.com/${META}/me`, { fields: "user_id,username,followers_count", access_token: long.access_token });
    return [{
      externalId: String(me.user_id || me.id),
      handle: me.username,
      url: `https://www.instagram.com/${me.username}/`,
      followers: me.followers_count || 0,
      accessToken: long.access_token,
      refreshToken: VIA_INSTAGRAM,
      expiresAt: inSeconds(long.expires_in),
    }];
  },
  async sync(a) {
    let token = a.access_token;
    let expiresAt: string | undefined;
    const viaMeta = a.refresh_token === VIA_META;
    // Instagram's own tokens last 60 days and can be renewed once they are a day old.
    if (!viaMeta && a.expires_at && Date.parse(a.expires_at) < Date.now() + 30 * 86400_000) {
      const t = await get("https://graph.instagram.com/refresh_access_token", { grant_type: "ig_refresh_token", access_token: token });
      token = t.access_token;
      expiresAt = inSeconds(t.expires_in);
    }
    const api = `https://graph.${viaMeta ? "facebook" : "instagram"}.com/${META}`;
    const owner = viaMeta ? a.external_id : "me";
    const me = await get(`${api}/${owner}`, { fields: "followers_count", access_token: token });
    const media = await get(`${api}/${owner}/media`, {
      fields: "id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count",
      limit: "30",
      access_token: token,
    });
    const items = await Promise.all(
      media.data.map(async (m: Json): Promise<Item> => {
        const insights = await get(`${api}/${m.id}/insights`, { metric: "views,saved,shares", access_token: token }).catch(() => ({ data: [] }));
        const value = (name: string) => {
          const x = insights.data.find((d: Json) => d.name === name);
          return x?.total_value?.value ?? x?.values?.[0]?.value ?? 0;
        };
        return {
          external_id: m.id,
          kind: m.media_product_type === "REELS" ? "reel" : m.media_type === "VIDEO" ? "video" : "post",
          title: firstLine(m.caption, "Untitled post"),
          caption: m.caption?.slice(0, 2000),
          url: m.permalink,
          thumbnail_url: m.thumbnail_url || (m.media_type === "VIDEO" ? undefined : m.media_url),
          published_at: m.timestamp,
          views: value("views"),
          likes: m.like_count || 0,
          comments: m.comments_count || 0,
          shares: value("shares"),
          saves: value("saved"),
        };
      }),
    );
    return { followers: me.followers_count || 0, items, accessToken: expiresAt && token, expiresAt };
  },
};

type Page = { id: string; name: string; link?: string; followers_count?: number; access_token: string };
// Page tokens made from a long-lived user token do not expire.
const asPage = (p: Page): Connection => ({
  platform: "facebook",
  externalId: p.id,
  handle: p.name,
  url: p.link || `https://www.facebook.com/${p.id}`,
  followers: p.followers_count || 0,
  accessToken: p.access_token,
});

const facebook: Platform = {
  idKey: "FACEBOOK_APP_ID",
  secretKey: "FACEBOOK_APP_SECRET",
  authorizeUrl: (redirect, state) =>
    `https://www.facebook.com/${META}/dialog/oauth?${query({
      client_id: env("FACEBOOK_APP_ID"),
      redirect_uri: redirect,
      response_type: "code",
      scope: "pages_show_list,pages_read_engagement,read_insights",
      state,
    })}`,
  async connect(code, redirect) {
    const api = `https://graph.facebook.com/${META}`;
    const app = { client_id: env("FACEBOOK_APP_ID"), client_secret: env("FACEBOOK_APP_SECRET") };
    const short = await get(`${api}/oauth/access_token`, { ...app, redirect_uri: redirect, code });
    const long = await get(`${api}/oauth/access_token`, { ...app, grant_type: "fb_exchange_token", fb_exchange_token: short.access_token });
    const pages = await get(`${api}/me/accounts`, { fields: "id,name,link,followers_count,access_token", limit: "50", access_token: long.access_token });
    return pages.data.map(asPage);
  },
  async sync(a) {
    const api = `https://graph.facebook.com/${META}/${a.external_id}`;
    const access_token = a.access_token;
    const page = await get(api, { fields: "followers_count", access_token });
    const fields = "id,message,permalink_url,created_time,full_picture,status_type,shares,reactions.limit(0).summary(true),comments.limit(0).summary(true)";
    const posts = await get(`${api}/published_posts`, { fields: `${fields},insights.metric(post_media_view)`, limit: "30", access_token })
      .catch(() => get(`${api}/published_posts`, { fields, limit: "30", access_token }));
    return {
      followers: page.followers_count || 0,
      items: posts.data.map((p: Json): Item => ({
        external_id: p.id,
        kind: p.status_type === "added_video" ? "video" : "post",
        title: firstLine(p.message, "Untitled post"),
        caption: p.message?.slice(0, 2000),
        url: p.permalink_url,
        thumbnail_url: p.full_picture,
        published_at: p.created_time,
        views: Number(p.insights?.data?.[0]?.values?.[0]?.value) || 0,
        likes: p.reactions?.summary?.total_count || 0,
        comments: p.comments?.summary?.total_count || 0,
        shares: p.shares?.count || 0,
      })),
    };
  },
};

/**
 * One Meta login for everything: the person signs in with Facebook or Instagram, picks what to share,
 * and every Instagram account and Facebook Page they chose arrives together.
 */
const meta: Platform = {
  idKey: "META_APP_ID",
  secretKey: "META_APP_SECRET",
  extraKey: "META_CONFIG_ID",
  authorizeUrl: (redirect, state) =>
    `https://www.facebook.com/${META}/dialog/oauth?${query({
      client_id: env("META_APP_ID"),
      config_id: env("META_CONFIG_ID"),
      redirect_uri: redirect,
      response_type: "code",
      prompt: "login",
      state,
    })}`,
  async connect(code, redirect) {
    const api = `https://graph.facebook.com/${META}`;
    const t = await get(`${api}/oauth/access_token`, {
      client_id: env("META_APP_ID"), client_secret: env("META_APP_SECRET"), redirect_uri: redirect, code,
    });
    const access_token = t.access_token;
    const none = { data: [] };
    // Someone may share only Instagram or only Pages, so either list may be refused.
    const [accounts, pages] = await Promise.all([
      get(`${api}/me/assigned_instagram_accounts`, { fields: "id,username,followers_count", limit: "50", access_token }).catch(() => none),
      get(`${api}/me/accounts`, { fields: "id,name,link,followers_count,access_token", limit: "50", access_token }).catch(() => none),
    ]);
    // Ask Meta to tell us about new comments and mentions. Without it the hourly refresh still runs.
    await Promise.all(accounts.data.map((a: Json) => post(`${api}/${a.id}/subscribed_apps`, { subscribed_fields: "comments,mentions", access_token }).catch(() => null)));
    return [
      ...accounts.data.map((a: Json): Connection => ({
        platform: "instagram",
        externalId: a.id,
        handle: a.username,
        url: `https://www.instagram.com/${a.username}/`,
        followers: a.followers_count || 0,
        accessToken: access_token,
        refreshToken: VIA_META,
        expiresAt: inSeconds(t.expires_in),
      })),
      ...pages.data.filter((p: Json) => p.access_token).map(asPage),
    ];
  },
};

export const platforms: Record<string, Platform> = { meta, youtube, instagram, facebook };
export const isConfigured = (name: string) => {
  const p = platforms[name];
  return !!p && !!env(p.idKey) && !!env(p.secretKey) && (!p.extraKey || !!env(p.extraKey)) && !!env("YUKT_SERVER_SECRET");
};
