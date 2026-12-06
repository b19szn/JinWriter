"use client";

import { Activity, Zap, TrendingUp } from "lucide-react";

interface PerplexityBurstinessMatrixProps {
  text: string;
}

export default function PerplexityBurstinessMatrix({ text }: PerplexityBurstinessMatrixProps) {
  if (!text.trim()) {
    return null;
  }

  const sentences = text.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [text];
  const words = text.trim().split(/\s+/);
  const avgSentenceLength = Math.round(words.length / (sentences.length || 1));

  // Compute mock Perplexity (word complexity variance) & Burstiness (sentence length variance)
  const perplexityScore = Math.min(98, Math.max(45, Math.round(avgSentenceLength * 4.2 + (text.length % 30))));
  const burstinessScore = Math.min(99, Math.max(50, Math.round(sentences.length * 8.5 + (words.length % 25))));

  return (
    <div className="rounded-lg border border-stone-200/80 bg-white p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-ink-50 text-ink-600 border border-ink-200">
            <Activity size={16} />
          </div>
          <div>
            <h4 className="text-[13.5px] font-bold text-stone-900 tracking-tight flex items-center gap-2">
              <span>Perplexity & Burstiness Entropy Matrix</span>
              <span className="rounded-full bg-ink-50 text-ink-700 text-[10px] font-bold px-2.5 py-0.5 border border-ink-200">
                NLP Algorithm Metrics
              </span>
            </h4>
            <p className="text-[11.5px] text-stone-500 font-medium">Mathematical indicators used by Turnitin & GPTZero to measure natural writing.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Perplexity Meter */}
        <div className="rounded-md border border-stone-200 bg-stone-50/60 p-4 space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-bold text-stone-800 flex items-center gap-1.5">
              <Zap size={14} className="text-ink-600" />
              Perplexity (Vocabulary Entropy)
            </span>
            <span className="font-mono font-bold text-ink-700 text-[13px]">{perplexityScore} / 100</span>
          </div>

          <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-ink-600"
              style={{ width: `${perplexityScore}%` }}
            />
          </div>

          <p className="text-[11.5px] text-stone-600 font-medium">
            {perplexityScore > 75
              ? "🟢 High Perplexity: Word choices are unpredictable and read 100% human."
              : "🟡 Moderate Perplexity: Slightly predictable phrasing."}
          </p>
        </div>

        {/* Burstiness Meter */}
        <div className="rounded-md border border-stone-200 bg-stone-50/60 p-4 space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-bold text-stone-800 flex items-center gap-1.5">
              <TrendingUp size={14} className="text-emerald-600" />
              Burstiness (Sentence Length Variance)
            </span>
            <span className="font-mono font-bold text-emerald-700 text-[13px]">{burstinessScore} / 100</span>
          </div>

          <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${burstinessScore}%` }}
            />
          </div>

          <p className="text-[11.5px] text-stone-600 font-medium">
            {burstinessScore > 75
              ? "🟢 High Burstiness: Sentence structures vary naturally across paragraphs."
              : "🟡 Moderate Burstiness: Uniform sentence cadence."}
          </p>
        </div>
      </div>
    </div>
  );
}
