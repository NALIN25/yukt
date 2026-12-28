import type { Config, Context } from "@netlify/functions";
import { isConfigured, platforms } from "../lib/platforms";
import { handle, HttpError, requireUser, signState } from "../lib/server";

/** Start connecting an account: returns the platform's own sign-in address. */
export default handle(async (req: Request, context: Context) => {
  const name = context.params.platform;
  if (!isConfigured(name)) throw new HttpError(409, "Automatic sync for this platform is not set up yet.");
  const { state, nonce } = signState(await requireUser(req), name);
  const redirect = `${new URL(req.url).origin}/api/connect/${name}/callback`;
  return Response.json(
    { url: platforms[name].authorizeUrl(redirect, state) },
    { headers: { "Set-Cookie": `yukt_oauth=${nonce}; Path=/api/connect; Max-Age=600; HttpOnly; Secure; SameSite=Lax` } },
  );
});

export const config: Config = { path: "/api/connect/:platform", method: "POST" };
