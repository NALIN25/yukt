import type { Config } from "@netlify/functions";
import { env, serverRpc } from "../lib/server";

/** The morning reminders: posts planned for today, deadlines, waiting reviews and posts that took off. */
export default async () => {
  if (!env("YUKT_SERVER_SECRET")) return;
  console.log(`daily: ${await serverRpc<number>("server_daily", {})} reminders sent`);
};

// 02:30 UTC is 8 AM in India.
export const config: Config = { schedule: "30 2 * * *" };
