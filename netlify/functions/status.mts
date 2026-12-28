import type { Config } from "@netlify/functions";
import { isConfigured, platforms } from "../lib/platforms";
import { env } from "../lib/server";

/** Which features have their keys in place. Says yes or no, never the values. */
export default async () =>
  Response.json({ ai: !!env("ANTHROPIC_API_KEY"), connect: Object.keys(platforms).filter(isConfigured) });

export const config: Config = { path: "/api/status", method: "GET" };
