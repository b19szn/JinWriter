"use client";

import { useState } from "react";
import type { DailyCount } from "@/lib/admin/queries";

const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Pick a "nice" axis maximum and 2–4 gridlines for small integer counts. */
function niceScale(max: number) {
  if (max <= 4) return { top: Math.max(max, 1), ticks: Array.from({ length: Math.max(max, 1) + 1 }, (_, i) => i) };
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag;
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
}

/** Daily sign-ups as thin bars, with a hover/focus tooltip per day. */
export default function SignupsChart({
  data,
  unit = { one: "sign-up", many: "sign-ups", title: "Sign-ups" },
}: {
  data: DailyCount[];
  unit?: { one: string; many: string; title: string };
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(0, ...data.map((d) => d.count));
  const { top, ticks } = niceScale(max);
  const shown = active !== null ? data[active] : null;

  return (
    <figure>
      <div className="relative flex h-48 gap-3">
        {/* Y axis labels */}
        <div className="relative w-6 shrink-0 text-right text-[11px] tabular-nums text-stone-400" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 leading-none" style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}>
              {t}
            </span>
          ))}
        </div>

        <div className="relative flex-1" onMouseLeave={() => setActive(null)}>
          {/* Recessive gridlines */}
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden="true"
              className={`absolute inset-x-0 border-t ${t === 0 ? "border-stone-300" : "border-dashed border-stone-200"}`}
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}

          {/* Bars: 2px gap between neighbours, rounded only at the data end */}
          <div className="absolute inset-0 flex items-end gap-[2px]" aria-hidden="true">
            {data.map((d, i) => (
              <button
                key={d.day}
                type="button"
                tabIndex={-1}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className="group relative flex h-full flex-1 items-end"
              >
                <span
                  className={`block w-full rounded-t-[4px] transition-colors ${
                    active === i ? "bg-ink-800" : "bg-ink-500"
                  }`}
                  style={{ height: d.count ? `${(d.count / top) * 100}%` : 0, minHeight: d.count ? 3 : 0 }}
                />
              </button>
            ))}
          </div>

          {/* Tooltip */}
          {shown && active !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-stone-900 px-2.5 py-1.5 text-[12px] text-white shadow-lg"
              style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
            >
              <span className="text-stone-300">{dayLabel(shown.day)}</span>{" "}
              <span className="font-semibold tabular-nums">{shown.count}</span>{" "}
              {shown.count === 1 ? unit.one : unit.many}
            </div>
          )}
        </div>
      </div>

      {/* X axis: first, middle and last day only */}
      <div className="ml-9 mt-2 flex justify-between text-[11px] text-stone-400" aria-hidden="true">
        <span>{data[0] && dayLabel(data[0].day)}</span>
        <span>{data[Math.floor(data.length / 2)] && dayLabel(data[Math.floor(data.length / 2)].day)}</span>
        <span>{data.length > 0 && dayLabel(data[data.length - 1].day)}</span>
      </div>

      {/* Same data as a table, for screen readers */}
      <table className="sr-only">
        <caption>{unit.title} per day (UTC)</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>{unit.title}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <td>{dayLabel(d.day)}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
