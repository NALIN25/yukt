import { useState, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";
import { still } from "./motion";

export interface Point { label: string; detail?: string; value: number }
interface TrendProps { data: Point[]; format: (n: number) => string; name: string; type?: "area" | "bar"; height?: number }

/** One measure over time in one hue, with a tooltip and the same numbers as a table. */
export function Trend({ data, format, name, type = "area", height = 240 }: TrendProps) {
  const [table, setTable] = useState(false);
  const axis = { tick: { fill: "hsl(var(--muted-foreground))", fontSize: 12 }, tickLine: false, axisLine: false } as const;
  const shared = (
    <>
      <CartesianGrid vertical={false} stroke="hsl(var(--grid))" />
      <XAxis dataKey="label" {...axis} minTickGap={24} tickMargin={8} />
      <YAxis {...axis} width={56} tickFormatter={format} allowDecimals={false} tickCount={4} />
      <Tooltip
        cursor={type === "bar" ? { fill: "hsl(var(--muted))" } : { stroke: "hsl(var(--input))" }}
        isAnimationActive={false}
        content={({ active, payload }) => {
          const p = active && (payload?.[0]?.payload as Point);
          return p ? (
            <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-md">
              <div className="text-muted-foreground">{p.detail || p.label}</div>
              <div className="font-semibold">{format(p.value)} {name}</div>
            </div>
          ) : null;
        }}
      />
    </>
  );
  const margin = { top: 8, right: 8, bottom: 0, left: 0 };
  return (
    <div>
      {table ? (
        <div className="overflow-auto" style={{ maxHeight: height }}>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted-foreground"><th className="py-1.5 font-medium">Period</th><th className="py-1.5 text-right font-medium">{name}</th></tr></thead>
            <tbody>{data.map((d, i) => <tr key={i} className="border-t"><td className="py-1.5">{d.detail || d.label}</td><td className="py-1.5 text-right tabular-nums">{format(d.value)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div style={{ height }} role="img" aria-label={`Chart of ${name}, ${data.length} periods. Highest ${format(Math.max(0, ...data.map((d) => d.value)))}.`}>
          <ResponsiveContainer>
            {type === "area" ? (
              <AreaChart data={data} margin={margin}>
                {shared}
                <Area dataKey="value" type="monotone" stroke="hsl(var(--primary))" strokeWidth={2} fill="hsl(var(--primary))" fillOpacity={0.1} dot={false} activeDot={{ r: 5, stroke: "hsl(var(--card))", strokeWidth: 2 }} isAnimationActive={!still()} animationDuration={700} />
              </AreaChart>
            ) : (
              <BarChart data={data} margin={margin}>
                {shared}
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={!still()} animationDuration={700} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
      <button type="button" onClick={() => setTable(!table)} className="mt-2 rounded text-sm text-muted-foreground underline-offset-4 hover:underline">{table ? "Show the chart" : "Show as a table"}</button>
    </div>
  );
}

/** Ranked amounts. Every row carries its own name and number, so nothing depends on colour. */
export function Bars({ rows, format, className }: { rows: { key: string; label: ReactNode; value: number }[]; format: (n: number) => string; className?: string }) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className={cn("space-y-3.5", className)}>
      {rows.map((r) => (
        <li key={r.key}>
          <div className="mb-1 flex items-center justify-between gap-3 text-sm"><span className="flex min-w-0 items-center gap-2">{r.label}</span><span className="font-medium tabular-nums">{format(r.value)}</span></div>
          <div className="h-2 rounded-r"><div className="h-full min-w-[2px] rounded-r bg-primary" style={{ width: `${(100 * r.value) / top}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
