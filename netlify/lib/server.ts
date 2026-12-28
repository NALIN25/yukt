import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const env = (key: string) => process.env[key] || "";
const supabaseUrl = () => env("VITE_SUPABASE_URL");
const publicKey = () => env("VITE_SUPABASE_PUBLISHABLE_KEY");

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Call a database function, as the signed-in user when their token is given. */
export async function rpc<T>(name: string, args: Record<string, unknown>, userToken?: string): Promise<T> {
  const res = await fetch(`${supabaseUrl()}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: publicKey(),
      "Content-Type": "application/json",
      ...(userToken ? { Authorization: `Bearer ${userToken}` } : {}),
    },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) throw new HttpError(res.status, body?.message || `Database call ${name} failed`);
  return body as T;
}

/** Same, for the functions that only this server may call. */
export const serverRpc = <T>(name: string, args: Record<string, unknown>) =>
  rpc<T>(name, { secret: env("YUKT_SERVER_SECRET"), ...args });

export function bearer(req: Request): string {
  const token = req.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) throw new HttpError(401, "Sign in first.");
  return token;
}

export async function requireUser(req: Request): Promise<string> {
  const res = await fetch(`${supabaseUrl()}/auth/v1/user`, {
    headers: { apikey: publicKey(), Authorization: `Bearer ${bearer(req)}` },
  });
  if (!res.ok) throw new HttpError(401, "Your session has ended. Sign in again.");
  return (await res.json()).id;
}

const mac = (data: string) => createHmac("sha256", env("YUKT_SERVER_SECRET")).update(data).digest("base64url");

/** Signed, short-lived state for the OAuth round trip. The nonce is also set as a cookie. */
export function signState(userId: string, platform: string) {
  const nonce = randomBytes(16).toString("base64url");
  const data = Buffer.from(JSON.stringify({ userId, platform, nonce, exp: Date.now() + 10 * 60_000 })).toString("base64url");
  return { nonce, state: `${data}.${mac(data)}` };
}

export function readState(state: string, platform: string, nonce: string | undefined): string {
  const [data = "", sig = ""] = state.split(".");
  const expected = mac(data);
  const valid = sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!valid) throw new HttpError(400, "This connection link is not valid.");
  const s = JSON.parse(Buffer.from(data, "base64url").toString());
  if (s.exp < Date.now() || s.platform !== platform || !nonce || s.nonce !== nonce)
    throw new HttpError(400, "This connection link has expired. Start again.");
  return s.userId;
}

/** Turn thrown errors into JSON responses without leaking internals. */
export const handle =
  <A extends unknown[]>(fn: (req: Request, ...rest: A) => Promise<Response>) =>
  async (req: Request, ...rest: A) => {
    try {
      return await fn(req, ...rest);
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status >= 500 ? 502 : e.status });
      console.error(e);
      return Response.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
    }
  };
