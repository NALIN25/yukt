import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { sampleChat, sampleShaped, sampleText } from "./demo-ai";
import { demoRole } from "./store";
import type { ContentKind, PlatformId } from "./types";

export type AiInput = Record<string, unknown>;

/** Call one of our own server functions as the signed-in person. */
export async function api(path: string, body?: unknown, signal?: AbortSignal): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}) },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    throw new Error(problem?.error || "The server did not answer. Try again.");
  }
  return res;
}
/** Work the assistant prepared. Nothing is saved until the person confirms it. */
export interface Act { name: string; input: Record<string, unknown> }
export interface Turn { role: "user" | "assistant"; content: string }
interface Listen { onText: (whole: string) => void; onAct?: (a: Act) => void; history?: Turn[]; signal: AbortSignal }

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The demo writes out ready-made examples, so people can see the tools without an account. */
async function pretend(task: string, input: AiInput, { onText, onAct, signal }: Listen) {
  const { text, act } = task === "chat" ? sampleChat(String(input.question ?? "")) : { text: sampleText(task), act: undefined };
  await wait(500);
  const words = text.split(/(?<=\s)/);
  for (let i = 0; i < words.length && !signal.aborted; i += 3) {
    onText(words.slice(0, i + 3).join(""));
    await wait(28);
  }
  if (act && !signal.aborted) onAct?.(act);
  return text;
}

/** Send one request and report the answer as it is written. Throws when it breaks off. */
export async function stream(task: string, input: AiInput, listen: Listen): Promise<string> {
  if (demoRole()) return pretend(task, input, listen);
  const reader = (await api("/api/ai", { task, input, history: listen.history }, listen.signal)).body!.getReader();
  const decoder = new TextDecoder();
  let out = "";
  let buffer = "";
  let finished = false;
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line);
      if (event.t) listen.onText((out += event.t));
      if (event.act) listen.onAct?.(event.act);
      if (event.done) finished = true;
      if (event.error) throw new Error(event.error);
    }
    if (done) break;
  }
  if (!finished) throw new Error("The answer stopped early. Try again.");
  return out;
}
export const reason = (e: unknown) => (e instanceof Error ? e.message : "AI could not finish. Try again.");

/** One streamed answer on screen. Starting again, or leaving the page, stops the one before. */
export function useAi() {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const abort = useRef<AbortController>();
  useEffect(() => () => abort.current?.abort(), []);

  const stop = useCallback(() => abort.current?.abort(), []);
  const run = useCallback(async (task: string, input: AiInput): Promise<string> => {
    abort.current?.abort();
    const mine = (abort.current = new AbortController());
    setText("");
    setError("");
    setRunning(true);
    try {
      return await stream(task, input, { signal: mine.signal, onText: (t) => !mine.signal.aborted && setText(t) });
    } catch (e) {
      if (!mine.signal.aborted) setError(reason(e));
      return "";
    } finally {
      if (abort.current === mine) setRunning(false);
    }
  }, []);
  return { text, error, running, run, stop, setText };
}

export interface Review {
  verdict: "ready" | "needs_changes";
  summary: string;
  checks: { label: string; status: "pass" | "warn" | "fail"; note: string }[];
  check_yourself: string[];
  suggested_caption: string;
}
export interface Plan { headline: string; moves: { title: string; platform: PlatformId; kind: ContentKind; why: string; opening: string; in_days: number }[] }
export interface Pack {
  title: string; hooks: string[]; script: { time: string; shot: string; say: string; screen: string }[]; cover: string; caption: string; hashtags: string[]; reply: string;
}
interface Shapes { review: Review; plan: Plan; pack: Pack }
/** Tools that answer with data, which the app lays out itself. */
export async function shaped<T extends keyof Shapes>(task: T, input: AiInput): Promise<Shapes[T]> {
  if (demoRole()) {
    await wait(1400);
    return sampleShaped[task];
  }
  return (await (await api("/api/ai", { task, input })).json()).result;
}

/** Which server features have their keys set. */
export function useServerStatus() {
  const q = useQuery({
    queryKey: ["server-status"],
    staleTime: Infinity,
    queryFn: async (): Promise<{ ai: boolean; connect: string[] }> => {
      const res = await fetch("/api/status");
      if (!res.ok || !res.headers.get("content-type")?.includes("json")) return { ai: false, connect: [] };
      return res.json();
    },
  });
  return q.data;
}
