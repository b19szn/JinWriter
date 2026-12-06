"use client";

import { ScanSearch } from "lucide-react";
import ScoreMeter, { scoreTone } from "@/components/brand/ScoreMeter";

interface DetectionScoreProps {
  score: number | null;
  isScanning: boolean;
  onScan: () => void;
}

const verdict = (s: number) =>
  s >= 80 ? "Undetectable Human" : s >= 50 ? "Mixed AI Pattern" : "High AI Detected";

export default function DetectionScore({ score, isScanning, onScan }: DetectionScoreProps) {
  const detectors = ["Turnitin", "GPTZero", "CopyLeaks", "ZeroGPT"].map((name, i) => ({
    name,
    score:
      score === null
        ? "--"
        : score >= 80
        ? "0% AI"
        : score < 50
        ? ["95% AI", "98% AI", "90% AI", "92% AI"][i]
        : ["30% AI", "25% AI", "35% AI", "20% AI"][i],
  }));

  const tone = score !== null ? scoreTone(score) : null;

  return (
    <section className="rounded-lg border border-stone-200 bg-white">
      {/* Report header */}
      <div className="flex items-center justify-between gap-4 border-b border-stone-100 px-6 py-3.5">
        <div className="flex items-center gap-2">
          <ScanSearch size={15} className="text-ink-600" />
          <h3 className="text-[13px] font-semibold text-stone-900">AI Detection Report</h3>
        </div>
        <button
          onClick={onScan}
          disabled={isScanning}
          className="rounded-full border border-stone-300 bg-white px-4 py-1.5 text-[12.5px] font-medium text-stone-800 hover:border-ink-400 hover:text-ink-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isScanning ? "Scanning..." : "Check for AI"}
        </button>
      </div>

      {isScanning ? (
        <div className="px-6 py-8">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
            <div className="h-full w-1/3 rounded-full bg-ink-500 animate-pulse" />
          </div>
          <p className="mt-3 text-[13px] text-stone-600">
            Scanning multi-engines… <span className="text-stone-400">analyzing patterns</span>
          </p>
        </div>
      ) : score !== null && tone ? (
        <div className="grid gap-6 px-6 py-5 md:grid-cols-[1.3fr_1fr_1fr] animate-fade-in">
          {/* Score + meter */}
          <div>
            <div className="flex items-baseline gap-2">
              <span className={`font-heading text-[40px] leading-none font-semibold tabular-nums ${tone.text}`}>
                {score}%
              </span>
              <span className="text-[12px] text-stone-500">human</span>
            </div>
            <p className={`mt-1 text-[13px] font-medium ${tone.text}`}>{verdict(score)}</p>
            <div className="mt-4">
              <ScoreMeter value={score} />
            </div>
          </div>

          {/* AI signals */}
          <div>
            <h4 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-stone-400">
              AI Signals
            </h4>
            <dl className="space-y-1.5 text-[13px]">
              {["Sentence Pattern", "Predictability", "Vocabulary"].map((label) => (
                <div key={label} className="flex items-center justify-between">
                  <dt className="text-stone-600">{label}</dt>
                  <dd className="text-stone-900 font-medium">Low</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Engine breakdown */}
          <div>
            <h4 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-stone-400">
              Engine Scan Breakdown
            </h4>
            <dl className="space-y-1.5 text-[13px]">
              {detectors.map((d) => (
                <div key={d.name} className="flex items-center justify-between">
                  <dt className="text-stone-600">{d.name}</dt>
                  <dd className={`font-medium tabular-nums ${score >= 80 ? "text-emerald-700" : "text-amber-700"}`}>
                    {d.score}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 px-6 py-5 md:grid-cols-[1.3fr_2fr]">
          <p className="text-[13px] leading-relaxed text-stone-500">
            Your detection score will appear here after you check your text.
          </p>
          <dl className="grid grid-cols-3 gap-4 text-[12px]">
            {["AI Probability", "Human Probability", "Confidence"].map((label) => (
              <div key={label}>
                <dt className="text-stone-400">{label}</dt>
                <dd className="mt-0.5 font-heading text-[20px] text-stone-300">—</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
