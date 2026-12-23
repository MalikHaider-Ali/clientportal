"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { StatusCount, TrendBucket } from "@/lib/portal/overview";

// Colors are the design tokens themselves, so the charts follow globals.css.
const HEIGHT = 264;
const TICK = { fill: "var(--ink-muted)", fontSize: 12 };
const VALUE = { fill: "var(--ink-secondary)", fontSize: 12, fontWeight: 500 };
const CURSOR = { fill: "var(--bg-hover)", stroke: "none" };

const SERIES = [
  { key: "invites", label: "Invitations sent", color: "var(--accent-primary)" },
  { key: "approved", label: "Documents approved", color: "var(--status-approved-text)" },
] as const;

/** Clients at each onboarding stage, in the order they happen. */
export function StatusChart({ data }: { data: StatusCount[] }) {
  return (
    <figure>
      <div aria-hidden="true" style={{ height: HEIGHT }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="label"
              width={156}
              tickLine={false}
              axisLine={{ stroke: "var(--border-strong)" }}
              tick={{ ...TICK, fill: "var(--ink-secondary)" }}
            />
            <Tooltip cursor={CURSOR} content={ChartTooltip} isAnimationActive={false} />
            <Bar dataKey="count" name="Clients" fill="var(--accent-primary)" barSize={18} radius={[0, 4, 4, 0]} isAnimationActive={false}>
              <LabelList dataKey="count" position="right" style={VALUE} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        caption="Clients by onboarding status"
        head={["Status", "Clients"]}
        rows={data.map((row) => [row.label, row.count])}
      />
    </figure>
  );
}

/** Invitations sent and documents approved over the last 30 days. */
export function TrendChart({ data }: { data: TrendBucket[] }) {
  return (
    <figure>
      <ul aria-hidden="true" className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-secondary">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: series.color }} />
            {series.label}
          </li>
        ))}
      </ul>
      <div aria-hidden="true" style={{ height: HEIGHT - 28 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--border-hairline)" />
            <XAxis dataKey="start" tickLine={false} axisLine={{ stroke: "var(--border-strong)" }} tick={TICK} interval={0} />
            <YAxis allowDecimals={false} domain={[0, "dataMax"]} width={24} tickLine={false} axisLine={false} tick={TICK} />
            <Tooltip cursor={CURSOR} content={ChartTooltip} isAnimationActive={false} />
            {SERIES.map((series) => (
              <Bar
                key={series.key}
                dataKey={series.key}
                name={series.label}
                fill={series.color}
                maxBarSize={18}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        caption="Invitations sent and documents approved, in five-day periods"
        head={["Period", ...SERIES.map((series) => series.label)]}
        rows={data.map((row) => [row.range, row.invites, row.approved])}
      />
    </figure>
  );
}

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  const range = (payload[0].payload as Partial<TrendBucket>).range;
  return (
    <div className="rounded-md border border-hairline bg-surface px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-ink">{range ?? label}</p>
      {payload.map((item) => (
        <p key={String(item.name)} className="mt-1 flex items-center gap-1.5 text-ink-secondary">
          <span className="size-2 rounded-sm" style={{ background: item.color }} />
          {item.name}
          <span className="font-mono-tabular ml-auto pl-3 font-medium text-ink">{String(item.value)}</span>
        </p>
      ))}
    </div>
  );
}

/** The chart's numbers for screen readers; the drawing itself is hidden from them. */
function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col">{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {values.map((value, index) => (
                <td key={index}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
