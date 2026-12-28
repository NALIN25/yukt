import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { demoRole } from "./store";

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
const DEMO = "The demo has no live AI. Create a free account to use it on your own content.";

/** Streams an AI answer. Starting again, or leaving the page, stops the one before. */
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
    let out = "";
    let finished = false;
    setText("");
    setError("");
    setRunning(true);
    const take = (line: string) => {
      if (!line.trim()) return;
      const event = JSON.parse(line);
      if (event.t) setText((out += event.t));
      if (event.done) finished = true;
      if (event.error) throw new Error(event.error);
    };
    try {
      if (demoRole()) throw new Error(DEMO);
      const reader = (await api("/api/ai", { task, input }, mine.signal)).body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        lines.forEach(take);
        if (done) break;
      }
      if (!finished) throw new Error("The answer stopped early. Try again.");
    } catch (e) {
      if (!mine.signal.aborted) setError(e instanceof Error ? e.message : "AI could not finish. Try again.");
    } finally {
      if (abort.current === mine) setRunning(false);
    }
    return finished ? out : "";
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
export async function review(input: AiInput): Promise<Review> {
  if (demoRole()) throw new Error(DEMO);
  return (await (await api("/api/ai", { task: "review", input })).json()).result;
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
