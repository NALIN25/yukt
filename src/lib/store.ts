import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { demo } from "./demo";
import type { TableName, Tables } from "./types";

/**
 * One small data layer for the whole app. Signed-in people read and write Supabase, where row level
 * security decides what they may see. The demo runs the same screens on made-up rows in memory.
 */
export interface ListOptions {
  eq?: Record<string, unknown>;
  in?: [column: string, values: string[]];
  /** Rows where any of these column/value pairs match. Values must be ids. */
  any?: [column: string, value: string][];
  /** Rows whose list column contains the value. */
  has?: [column: string, value: string][];
  /** Rows where any of the columns contains the text. */
  search?: [columns: string[], text: string];
  max?: [column: string, value: number];
  order?: [column: string, direction: "asc" | "desc"];
  limit?: number;
}
export interface Store {
  list<T extends TableName>(table: T, o?: ListOptions): Promise<Tables[T][]>;
  insert<T extends TableName>(table: T, row: Partial<Tables[T]>): Promise<void>;
  upsert<T extends TableName>(table: T, row: Partial<Tables[T]>, key: string): Promise<void>;
  update<T extends TableName>(table: T, match: Partial<Tables[T]>, patch: Partial<Tables[T]>): Promise<void>;
  remove<T extends TableName>(table: T, id: string): Promise<void>;
  call<R = unknown>(fn: string, args: Record<string, unknown>): Promise<R>;
}

// Payout columns still exist on old profiles rows and are not readable, so the columns are named.
const PROFILE = "id,user_id,name,avatar_url,role,headline,bio,location,website,niches,languages,rate_from,available,onboarded,created_at";
const check = (error: { message: string; code?: string } | null) => {
  if (!error) return;
  if (error.code === "23505") throw new Error("That already exists.");
  throw new Error(error.message);
};

const live: Store = {
  async list(table, o = {}) {
    let q = supabase.from(table).select(table === "profiles" ? PROFILE : "*");
    for (const [k, v] of Object.entries(o.eq || {})) q = q.eq(k, v as string);
    if (o.in) q = q.in(o.in[0], o.in[1]);
    if (o.any) q = q.or(o.any.map(([k, v]) => `${k}.eq.${v}`).join(","));
    for (const [k, v] of o.has || []) q = q.contains(k, [v]);
    // Commas, brackets and wildcards have a meaning in this filter, so they are taken out of the text.
    const words = o.search?.[1].replace(/[,()%*\\"_:]/g, " ").trim();
    if (words) q = q.or(o.search![0].map((k) => `${k}.ilike.%${words}%`).join(","));
    if (o.max) q = q.lte(o.max[0], o.max[1]);
    if (o.order) q = q.order(o.order[0], { ascending: o.order[1] === "asc" });
    const { data, error } = await q.limit(o.limit ?? 500);
    check(error);
    return (data ?? []) as never;
  },
  async insert(table, row) {
    check((await supabase.from(table).insert(row as never)).error);
  },
  async upsert(table, row, key) {
    check((await supabase.from(table).upsert(row as never, { onConflict: key })).error);
  },
  async update(table, match, patch) {
    check((await supabase.from(table).update(patch as never).match(match as never)).error);
  },
  async remove(table, id) {
    check((await supabase.from(table).delete().eq("id", id)).error);
  },
  async call(fn, args) {
    const { data, error } = await supabase.rpc(fn, args);
    check(error);
    return data;
  },
};

export type DemoRole = "creator" | "brand" | "manager";
const KEY = "yukt-demo";
export const demoRole = () => sessionStorage.getItem(KEY) as DemoRole | null;
export function setDemo(role: DemoRole | null) {
  if (role) sessionStorage.setItem(KEY, role);
  else sessionStorage.removeItem(KEY);
}
export const store = (): Store => (demoRole() ? demo : live);

export function useList<T extends TableName>(table: T, o: ListOptions = {}, enabled = true) {
  const q = useQuery({
    queryKey: [table, o],
    queryFn: () => store().list(table, o),
    enabled: enabled && !(o.in && o.in[1].length === 0),
  });
  return { rows: q.data ?? [], loading: q.isLoading, error: q.error };
}

/** Run a change, refresh what is on screen, and say plainly when it fails. */
export function useAction() {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (work: () => Promise<unknown>, done?: string): Promise<boolean> => {
      setBusy(true);
      try {
        await work();
        // The daily plan costs an AI request, so a change elsewhere must not write it again.
        await client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "daily-plan" });
        if (done) toast.success(done);
        return true;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "That did not work. Try again.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [client],
  );
  return { run, busy };
}
