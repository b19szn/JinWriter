"use client";

import { useState } from "react";

// Two weeks of tool use as stacked bars, one bar per UTC day. Colours follow the tool, the same
// as the tool cards above (validated for colour-blind separation and 3:1 contrast on white).

export const SERIES = [
  { key: "humanize", label: "Humanizer", color: "var(--tool-humanize)" },
  { key: "scan", label: "AI Detector", color: "var(--tool-scan)" },
  { key: "write", label: "AI Writer", color: "var(--tool-write)" },
] as const;

type Day = { day: string; humanize: number; scan: number; write: number };

const fmtDay = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });

/** A "nice" axis maximum: 1, 2, 5 × 10ⁿ at or above the data. */
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((n) => n >= v) ?? v;
}

export default function ActivityChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const totals = days.map((d) => d.humanize + d.scan + d.write);
  const max = niceMax(Math.max(...totals, 0));
  const ticks = [0, max / 2, max];
  const H = 216;

  return (
    <div className="relative">
      {/* Legend */}
      <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-[0.75rem] text-stone-600">
        {SERIES.map((s) => (
          <li key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>

      <div className="relative flex gap-3" aria-hidden="true">
        {/* Y axis */}
        <div className="relative w-6 shrink-0 text-right text-[0.6875rem] tabular-nums text-stone-400" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / max) * H }}>
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          {/* Grid */}
          {ticks.map((t) => (
            <div key={t} className={`absolute inset-x-0 border-t ${t === 0 ? "border-stone-300" : "border-dashed border-stone-200"}`} style={{ top: H - (t / max) * H }} />
          ))}

          {/* Bars */}
          <div className="relative flex items-end gap-[3px] sm:gap-1.5" style={{ height: H }} onMouseLeave={() => setHover(null)}>
            {days.map((d, i) => {
              const total = totals[i];
              return (
                <div
                  key={d.day}
                  className="group relative flex h-full flex-1 cursor-default items-end justify-center"
                  onMouseEnter={() => setHover(i)}
                >
                  <div className={`absolute inset-0 rounded-md transition-colors ${hover === i ? "bg-stone-100" : ""}`} />
                  <div className="relative flex w-full max-w-[26px] flex-col-reverse gap-[2px]" style={{ height: (total / max) * H }}>
                    {SERIES.map((s, k) => {
                      const v = d[s.key];
                      if (!v) return null;
                      const isTop = SERIES.slice(k + 1).every((n) => !d[n.key]);
                      return (
                        <div
                          key={s.key}
                          className={isTop ? "rounded-t-[4px]" : ""}
                          style={{ height: `calc(${(v / total) * 100}% - 2px)`, minHeight: 2, background: s.color }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tooltip */}
          {hover !== null && (
            <div
              className="pointer-events-none absolute z-10 w-44 -translate-x-1/2 -translate-y-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-[0.75rem] shadow-lg"
              style={{
                left: `clamp(88px, ${((hover + 0.5) / days.length) * 100}%, calc(100% - 88px))`,
                top: Math.max(0, H - (totals[hover] / max) * H - 8),
              }}
            >
              <p className="font-medium text-stone-900">{fmtDay(days[hover].day, { weekday: "short", month: "short", day: "numeric" })}</p>
              <ul className="mt-1.5 space-y-1">
                {SERIES.map((s) => (
                  <li key={s.key} className="flex items-center justify-between gap-3 text-stone-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[2px]" style={{ background: s.color }} />
                      {s.label}
                    </span>
                    <span className="tabular-nums text-stone-900">{days[hover][s.key]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* X axis: first, middle and last day */}
          <div className="mt-2 flex justify-between text-[0.6875rem] text-stone-400">
            <span>{fmtDay(days[0].day, { month: "short", day: "numeric" })}</span>
            <span>{fmtDay(days[Math.floor(days.length / 2)].day, { month: "short", day: "numeric" })}</span>
            <span>Today</span>
          </div>
        </div>
      </div>

      {/* The same numbers as a table, for screen readers */}
      <table className="sr-only">
        <caption>Tool uses per day, last {days.length} days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            {SERIES.map((s) => (
              <th key={s.key} scope="col">{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">{fmtDay(d.day, { month: "short", day: "numeric" })}</th>
              {SERIES.map((s) => (
                <td key={s.key}>{d[s.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
