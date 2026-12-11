"use client";

import { Loader2, ScanSearch } from "lucide-react";
import ScoreMeter, { scoreTone } from "@/components/brand/ScoreMeter";
import type { DetectionResult } from "@/lib/detector/shared";

interface DetectionScoreProps {
  /** 0–100 human score. */
  score: number | null;
  result?: DetectionResult | null;
  error?: string;
  isScanning: boolean;
  onScan: () => void;
  /** Which text the check runs on. */
  target: "input" | "humanized";
  /** Nothing to scan yet. */
  disabled?: boolean;
}

const verdict = (s: number) => (s >= 80 ? "Reads as human" : s >= 50 ? "Mixed signals" : "Reads as AI");
const aiTone = (ai: number) => (ai < 38 ? "text-emerald-700" : ai < 62 ? "text-amber-700" : "text-rose-700");

/** The Humanizer's sidebar: an AI check of the humanized text (or the input, before humanizing). */
export default function DetectionScore({ score, result, error, isScanning, onScan, target, disabled }: DetectionScoreProps) {
  const tone = score !== null ? scoreTone(score) : null;

  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <div className="border-b border-stone-100 px-5 py-4">
        <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">Detection score</h2>
        <p className="mt-0.5 text-[0.75rem] text-stone-500">Checks {target === "humanized" ? "your humanized text" : "your input text"}</p>
      </div>

      {error && !isScanning && (
        <p role="alert" className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-[0.78125rem] text-amber-900">
          {error}
        </p>
      )}

      <div aria-live="polite">
        {isScanning ? (
          <div className="flex flex-col items-center px-5 py-9 text-center">
            <Loader2 size={22} className="animate-spin text-ink-600" aria-hidden="true" />
            <p className="mt-3 text-[0.8125rem] font-medium text-stone-700">Scanning…</p>
            <p className="mt-0.5 text-[0.75rem] text-stone-400">Running every detection engine</p>
          </div>
        ) : score !== null && tone ? (
          <div className="px-5 py-5 animate-fade-in">
            <div className="flex items-baseline gap-2">
              <span className={`font-heading text-[2.5rem] font-semibold leading-none tabular-nums ${tone.text}`}>{score}%</span>
              <span className="text-[0.78125rem] text-stone-500">human</span>
            </div>
            <p className={`mt-1 text-[0.8125rem] font-medium ${tone.text}`}>{verdict(score)}</p>
            <div className="mt-4">
              <ScoreMeter value={score} />
            </div>

            {(result?.engines?.length ?? 0) > 0 && (
              <div className="mt-6">
                <h3 className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-stone-400">Engines</h3>
                <dl className="space-y-1.5 text-[0.8125rem]">
                  {result!.engines.map((e) => (
                    <div key={e.id} className="flex items-center justify-between gap-2">
                      <dt className="truncate text-stone-600">{e.label}</dt>
                      <dd className={`shrink-0 font-medium tabular-nums ${e.ai === null ? "text-stone-400" : aiTone(e.ai)}`}>
                        {e.ai === null ? "Off" : `${e.ai}% AI`}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {(result?.signals?.length ?? 0) > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-stone-400">Signals</h3>
                <dl className="space-y-1.5 text-[0.8125rem]">
                  {result!.signals.slice(0, 4).map((sig) => (
                    <div key={sig.id} className="flex items-center justify-between gap-2">
                      <dt className="truncate text-stone-600">{sig.label}</dt>
                      <dd className={`shrink-0 font-medium ${sig.direction === "ai" ? "text-rose-700" : "text-emerald-700"}`}>
                        {sig.direction === "ai" ? "AI-like" : "Human-like"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center px-5 py-9 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-500">
              <ScanSearch size={18} aria-hidden="true" />
            </span>
            <p className="mt-3 text-[0.84375rem] font-medium text-stone-800">No score yet</p>
            <p className="mt-0.5 max-w-[14rem] text-[0.75rem] leading-relaxed text-stone-500">
              Check how human your text reads before and after humanizing.
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 p-4">
        <button
          type="button"
          onClick={onScan}
          disabled={isScanning || disabled}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-full border border-stone-300 bg-white text-[0.8125rem] font-medium text-stone-800 transition-colors hover:border-ink-400 hover:text-ink-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ScanSearch size={14} aria-hidden="true" />
          {isScanning ? "Scanning…" : score !== null ? "Check again" : "Check for AI"}
        </button>
      </div>
    </section>
  );
}
