import Anthropic from "@anthropic-ai/sdk";
import type { Config } from "@netlify/functions";
import { chatTools, packSchema, packSystem, planSchema, planSystem, reviewSchema, reviewSystem, systemFor, taskNames } from "../lib/prompts";
import { bearer, env, handle, HttpError, rpc } from "../lib/server";

const MAX_INPUT = 24_000;
/** These answer with data in a fixed shape. The rest answer with running text. */
const SHAPED: Record<string, { system: string; schema: Record<string, unknown> }> = {
  review: { system: reviewSystem, schema: reviewSchema },
  plan: { system: planSystem, schema: planSchema },
  pack: { system: packSystem, schema: packSchema },
};
type Turn = { role: "user" | "assistant"; content: string };
/** Earlier turns of a chat, newest kept, always starting with the person. */
function earlier(raw: unknown): Turn[] {
  if (!Array.isArray(raw)) return [];
  const turns = raw.slice(-12).filter((t): t is Turn => (t?.role === "user" || t?.role === "assistant") && typeof t.content === "string" && !!t.content.trim());
  while (turns.length && turns[0].role !== "user") turns.shift();
  return turns.map(({ role, content }) => ({ role, content: content.slice(0, 6000) }));
}

function friendly(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return "The AI key is not valid. The site owner needs to check it.";
  if (e instanceof Anthropic.RateLimitError) return "AI is busy right now. Try again in a minute.";
  if (e instanceof Anthropic.APIConnectionError) return "Could not reach the AI service. Try again.";
  return "AI could not finish this one. Try again.";
}

export default handle(async (req: Request) => {
  const token = bearer(req);
  const { task, input, history } = await req.json().catch(() => ({}));
  const shaped = Object.hasOwn(SHAPED, task) ? SHAPED[task] : undefined;
  if ((!shaped && !taskNames.includes(task)) || typeof input !== "object" || !input) throw new HttpError(400, "Unknown AI request.");
  const material = Object.entries(input)
    .filter(([, v]) => v !== "" && v != null)
    .map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`)
    .join("\n\n");
  if (material.length > MAX_INPUT) throw new HttpError(413, "That is too long. Shorten the text and try again.");
  if (!env("ANTHROPIC_API_KEY")) throw new HttpError(503, "AI is not switched on for this site yet.");

  // Checks the session and counts the request in one step.
  const left = await rpc<number>("use_ai_credit", {}, token).catch((e) => {
    if (e.message === "AI_LIMIT") throw new HttpError(429, "You have used today's 25 AI requests. They reset tomorrow.");
    throw new HttpError(401, "Your session has ended. Sign in again.");
  });

  const client = new Anthropic({ maxRetries: 1, timeout: 55_000 });
  const request = {
    model: env("AI_MODEL") || "claude-opus-5-6",
    max_tokens: 8000,
    system: shaped?.system ?? systemFor(task),
    messages: [...(task === "chat" ? earlier(history) : []), { role: "user" as const, content: `<input>\n${material}\n</input>` }],
  };

  if (shaped) {
    try {
      const message = await client.messages.create({
        ...request,
        output_config: { effort: "low", format: { type: "json_schema", schema: shaped.schema } },
      });
      if (message.stop_reason !== "end_turn") throw new Error(`stopped: ${message.stop_reason}`);
      const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      return Response.json({ result: JSON.parse(text), left });
    } catch (e) {
      console.error(`ai ${task}:`, e);
      throw new HttpError(502, friendly(e));
    }
  }

  // One JSON object per line: {t} for text, {act} for work it prepared, {error} if it breaks off, {done} at the end.
  const encoder = new TextEncoder();
  const stream = client.messages.stream({
    ...request,
    output_config: { effort: "low" },
    ...(task === "chat" && { tools: chatTools.filter((t) => t.name !== "draft_campaign" || input.role === "brand") as Anthropic.Tool[] }),
  });
  const body = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(encoder.encode(JSON.stringify(o) + "\n"));
      try {
        for await (const event of stream)
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") send({ t: event.delta.text });
        const { stop_reason, content } = await stream.finalMessage();
        if (stop_reason === "tool_use") for (const b of content) if (b.type === "tool_use") send({ act: { name: b.name, input: b.input } });
        if (stop_reason === "refusal") send({ error: "AI declined this request. Try wording it differently." });
        else if (stop_reason === "max_tokens") send({ error: "The answer was cut short. Ask for something smaller." });
        else send({ done: true, left });
      } catch (e) {
        console.error("ai:", e);
        send({ error: friendly(e) });
      }
      controller.close();
    },
    cancel: () => stream.abort(),
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
});

export const config: Config = {
  path: "/api/ai",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
