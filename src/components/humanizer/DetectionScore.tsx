"use client";

import { ScanSearch } from "lucide-react";
import ScoreMeter, { scoreTone } from "@/components/brand/ScoreMeter";
import type { DetectionResult } from "@/lib/detector/shared";

interface DetectionScoreProps {
  /** 0–100 human score. */
  score: number | null;
  result?: DetectionResult | null;
  error?: string;
  isScanning: boolean;
  onScan: () => void;
  /** Which text the check runs on, shown in the header. */
  target?: "input" | "humanized";
}

const verdict = (s: number) =>
  s >= 80 ? "Undetectable Human" : s >= 50 ? "Mixed AI Pattern" : "High AI Detected";

export default function DetectionScore({ score, result, error, isScanning, onScan, target }: DetectionScoreProps) {
  const tone = score !== null ? scoreTone(score) : null;

  return (
    <section className="rounded-lg border border-stone-200 bg-white">
      {/* Report header */}
      <div className="flex items-center justify-between gap-4 border-b border-stone-100 px-6 py-3.5">
        <div className="flex items-center gap-2">
          <ScanSearch size={15} className="text-ink-600" />
          <h3 className="text-[0.8125rem] font-semibold text-stone-900">
            AI check{target && <span className="ml-1.5 font-normal text-stone-500">· {target === "humanized" ? "humanized text" : "your input"}</span>}
          </h3>
        </div>
        <button
          onClick={onScan}
          disabled={isScanning}
          className="rounded-full border border-stone-300 bg-white px-4 py-1.5 text-[0.78125rem] font-medium text-stone-800 hover:border-ink-400 hover:text-ink-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isScanning ? "Scanning..." : "Check for AI"}
        </button>
      </div>

      {error && !isScanning && (
        <p role="alert" className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-[0.78125rem] text-amber-900">{error}</p>
      )}
      {isScanning ? (
        <div className="px-6 py-8">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
            <div className="h-full w-1/3 rounded-full bg-ink-500 animate-pulse" />
          </div>
          <p className="mt-3 text-[0.8125rem] text-stone-600">
            Scanning multi-engines… <span className="text-stone-400">analyzing patterns</span>
          </p>
        </div>
      ) : score !== null && tone ? (
        <div className="grid gap-6 px-6 py-5 md:grid-cols-[1.3fr_1fr_1fr] animate-fade-in">
          {/* Score + meter */}
          <div>
            <div className="flex items-baseline gap-2">
              <span className={`font-heading text-[2.5rem] leading-none font-semibold tabular-nums ${tone.text}`}>
                {score}%
              </span>
              <span className="text-[0.75rem] text-stone-500">human</span>
            </div>
            <p className={`mt-1 text-[0.8125rem] font-medium ${tone.text}`}>{verdict(score)}</p>
            <div className="mt-4">
              <ScoreMeter value={score} />
            </div>
          </div>

          {/* AI signals */}
          <div>
            <h4 className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-stone-400">
              AI Signals
            </h4>
            <dl className="space-y-1.5 text-[0.8125rem]">
              {(result?.signals ?? []).slice(0, 4).map((sig) => (
                <div key={sig.id} className="flex items-center justify-between gap-2">
                  <dt className="truncate text-stone-600">{sig.label}</dt>
                  <dd className={`shrink-0 font-medium ${sig.direction === "ai" ? "text-rose-700" : "text-emerald-700"}`}>
                    {sig.direction === "ai" ? "AI-like" : "Human-like"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Engine breakdown */}
          <div>
            <h4 className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-stone-400">
              Engine Scan Breakdown
            </h4>
            <dl className="space-y-1.5 text-[0.8125rem]">
              {(result?.engines ?? []).map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-2">
                  <dt className="truncate text-stone-600">{e.label}</dt>
                  <dd className={`shrink-0 font-medium tabular-nums ${e.ai === null ? "text-stone-400" : e.ai < 38 ? "text-emerald-700" : e.ai < 62 ? "text-amber-700" : "text-rose-700"}`}>
                    {e.ai === null ? "Off" : `${e.ai}% AI`}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 px-6 py-5 md:grid-cols-[1.3fr_2fr]">
          <p className="text-[0.8125rem] leading-relaxed text-stone-500">
            Your detection score will appear here after you check your text.
          </p>
          <dl className="grid grid-cols-3 gap-4 text-[0.75rem]">
            {["AI Probability", "Human Probability", "Confidence"].map((label) => (
              <div key={label}>
                <dt className="text-stone-400">{label}</dt>
                <dd className="mt-0.5 font-heading text-[1.25rem] text-stone-300">—</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
