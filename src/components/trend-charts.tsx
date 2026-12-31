"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "@/lib/format";

export type TrendWeek = {
  weekStart: string;
  calls: number;
  answeredPct: number;
  handoffPct: number;
  avgCallSeconds: number;
};

const percent = (n: number) => `${n}%`;

// Every axis starts at zero, so a small wobble does not look like a crash.
const CHARTS = [
  { key: "calls", title: "Calls", format: formatNumber, unit: "", top: "auto" },
  { key: "answeredPct", title: "Answer rate", format: percent, unit: " points", top: 100 },
  { key: "handoffPct", title: "Handoff rate", format: percent, unit: " points", top: 40 },
  { key: "avgCallSeconds", title: "Average call length", format: (n: number) => `${n} sec`, unit: " sec", top: "auto" },
] as const;

const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date));

function changeText(now: number, before: number | undefined, unit: string) {
  if (before === undefined) return "First week of data";
  if (now === before) return "Same as the week before";
  return `${now > before ? "Up" : "Down"} ${formatNumber(Math.abs(now - before))}${unit} on the week before`;
}

export function TrendCharts({ weeks }: { weeks: TrendWeek[] }) {
  const latest = weeks.at(-1);
  if (!latest) return <p className="rounded-lg border border-line bg-white p-5">No weekly numbers yet.</p>;
  const previous = weeks.at(-2);
  // Every second week, counted back from the latest, so labels are evenly spaced.
  const ticks = weeks.filter((_, i) => (weeks.length - 1 - i) % 2 === 0).map((w) => w.weekStart);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {CHARTS.map(({ key, title, format, unit, top }) => (
          <figure key={key} className="min-w-0 rounded-lg border border-line bg-white p-4 sm:p-5">
            <figcaption>
              <h3 className="text-sm text-muted">{title}</h3>
              <p className="text-2xl font-semibold">{format(latest[key])}</p>
              <p className="text-sm text-muted">{changeText(latest[key], previous?.[key], unit)}</p>
            </figcaption>
            <div className="mt-4 h-44">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 176 }}>
                <LineChart data={weeks} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} title={`${title}, last ${weeks.length} weeks`}>
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis
                    dataKey="weekStart"
                    tickFormatter={shortDate}
                    tick={{ fontSize: 12, fill: "var(--color-muted)" }}
                    tickLine={false}
                    axisLine={{ stroke: "var(--color-line)" }}
                    ticks={ticks}
                    interval={0}
                    padding={{ left: 8, right: 8 }}
                  />
                  <YAxis
                    domain={[0, top === "auto" ? "auto" : (max: number) => Math.max(top, max)]}
                    tickFormatter={(n: number) => (key.endsWith("Pct") ? percent(n) : formatNumber(n))}
                    tick={{ fontSize: 12, fill: "var(--color-muted)" }}
                    tickLine={false}
                    axisLine={false}
                    tickCount={5}
                    width={48}
                  />
                  <Tooltip
                    cursor={{ stroke: "var(--color-muted)", strokeWidth: 1 }}
                    content={({ active, payload }) => {
                      const week = payload?.[0]?.payload as TrendWeek | undefined;
                      if (!active || !week) return null;
                      return (
                        <div className="rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm">
                          <p className="font-semibold">{format(week[key])}</p>
                          <p className="text-muted">Week of {shortDate(week.weekStart)}</p>
                        </div>
                      );
                    }}
                  />
                  <Line
                    dataKey={key}
                    name={title}
                    type="linear"
                    stroke="var(--color-chart)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dot={false}
                    activeDot={{ r: 5, fill: "var(--color-chart)", stroke: "#fff", strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </figure>
        ))}
      </div>

      <details className="mt-4 rounded-lg border border-line bg-white p-4">
        <summary className="cursor-pointer text-sm font-medium">Show these numbers as a table</summary>
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Weekly numbers table">
          <table className="w-full min-w-md text-right text-sm tabular-nums">
            <thead className="text-muted">
              <tr>
                <th scope="col" className="py-2 text-left font-medium">Week starting</th>
                {CHARTS.map((c) => (
                  <th key={c.key} scope="col" className="py-2 pl-4 font-medium">{c.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.weekStart} className="border-t border-line">
                  <th scope="row" className="py-2 text-left font-normal">{shortDate(w.weekStart)}</th>
                  {CHARTS.map((c) => (
                    <td key={c.key} className="py-2 pl-4">{c.format(w[c.key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
