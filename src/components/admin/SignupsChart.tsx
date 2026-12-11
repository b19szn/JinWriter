"use client";

import { useState } from "react";
import type { DailyCount } from "@/lib/admin/queries";

const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdShort = (cents: number) => {
  const d = cents / 100;
  return d >= 1000 ? `$${Math.round(d / 100) / 10}k` : `$${Math.round(d)}`;
};

/** Pick a "nice" axis maximum and 2–4 gridlines for small integer counts. */
function niceScale(max: number) {
  if (max <= 4) return { top: Math.max(max, 1), ticks: Array.from({ length: Math.max(max, 1) + 1 }, (_, i) => i) };
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag;
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
}

/** Daily sign-ups as thin bars, with a hover/focus tooltip per day. With money, counts are US cents. */
export default function SignupsChart({
  data,
  unit = { one: "sign-up", many: "sign-ups", title: "Sign-ups" },
  money = false,
}: {
  data: DailyCount[];
  unit?: { one: string; many: string; title: string };
  money?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(0, ...data.map((d) => d.count));
  // Money axes step in whole dollars.
  const scale = niceScale(money ? Math.ceil(max / 100) : max);
  const { top, ticks } = money ? { top: scale.top * 100, ticks: scale.ticks.map((t) => t * 100) } : scale;
  const tick = (t: number) => (money ? usdShort(t) : t);
  const value = (n: number) => (money ? usd.format(n / 100) : n);
  const shown = active !== null ? data[active] : null;

  return (
    <figure className="relative">
      <div className="relative flex h-48 gap-3">
        {/* Y axis labels */}
        <div className={`relative ${money ? "w-10" : "w-6"} shrink-0 text-right text-[0.6875rem] tabular-nums text-stone-400`} aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 leading-none" style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}>
              {tick(t)}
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
                  style={{ height: d.count > 0 ? `${(d.count / top) * 100}%` : 0, minHeight: d.count > 0 ? 3 : 0 }}
                />
              </button>
            ))}
          </div>

          {/* Tooltip */}
          {shown && active !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-stone-900 px-2.5 py-1.5 text-[0.75rem] text-white shadow-lg"
              style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
            >
              <span className="text-stone-300">{dayLabel(shown.day)}</span>{" "}
              <span className="font-semibold tabular-nums">{value(shown.count)}</span>{" "}
              {money ? unit.many : shown.count === 1 ? unit.one : unit.many}
            </div>
          )}
        </div>
      </div>

      {/* X axis: first, middle and last day only */}
      <div className={`${money ? "ml-[52px]" : "ml-9"} mt-2 flex justify-between text-[0.6875rem] text-stone-400`} aria-hidden="true">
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
              <td>{value(d.count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
