"use client";

import { useState } from "react";
import { Sparkles, Check, RefreshCw, AlertTriangle } from "lucide-react";

interface SentenceItem {
  id: string;
  text: string;
  score: number; // 0-100 AI score
  alternatives: string[];
}

interface SentenceHeatmapProps {
  fullText: string;
  onReplaceSentence: (oldText: string, newText: string) => void;
}

export default function SentenceHeatmap({ fullText, onReplaceSentence }: SentenceHeatmapProps) {
  const [selectedSentence, setSelectedSentence] = useState<SentenceItem | null>(null);

  if (!fullText.trim()) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center border border-dashed border-stone-200 rounded-lg bg-stone-50/50">
        <AlertTriangle size={24} className="text-stone-400 mb-2" />
        <p className="text-[13px] text-stone-700 font-bold">No Text to Analyze for Heatmap</p>
        <p className="text-[11.5px] text-stone-500 font-medium mt-0.5">Paste or humanize text above to see sentence-level AI risk tags.</p>
      </div>
    );
  }

  // Parse text into sentences and compute mock AI risk score per sentence
  const rawSentences = fullText.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [fullText];

  const sentences: SentenceItem[] = rawSentences.map((sentence, idx) => {
    const clean = sentence.trim();
    // Deterministic mock score based on text content
    let score = 12;
    if (clean.includes("indicates") || clean.includes("furthermore") || clean.includes("significant")) {
      score = 88;
    } else if (clean.includes("regular") || clean.includes("cognitive") || clean.includes("enhances")) {
      score = 54;
    } else if (clean.includes("however") || clean.includes("notably")) {
      score = 22;
    } else {
      score = (idx * 27 + clean.length * 3) % 90;
    }

    return {
      id: `s-${idx}`,
      text: sentence,
      score,
      alternatives: [
        clean.replace("indicates", "suggests").replace("significant", "notable"),
        "Research highlights how " + clean.toLowerCase().replace(/^(it is|studies show)/, ""),
        clean.replace("furthermore", "additionally").replace("substantially", "greatly")
      ]
    };
  });

  const getScoreColor = (score: number) => {
    if (score >= 70) return "bg-red-50 text-red-900 border-red-200 hover:bg-red-100 font-medium";
    if (score >= 35) return "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100 font-medium";
    return "bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100 font-medium";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 70) return { label: "High AI Risk", color: "bg-red-100 text-red-800 border border-red-200" };
    if (score >= 35) return { label: "Moderate Risk", color: "bg-amber-100 text-amber-800 border border-amber-200" };
    return { label: "Human Authentic", color: "bg-emerald-100 text-emerald-800 border border-emerald-200" };
  };

  return (
    <div className="rounded-lg border border-stone-200/80 bg-white p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-ink-50 text-ink-600 border border-ink-200">
            <Sparkles size={14} />
          </div>
          <div>
            <h4 className="text-[13.5px] font-bold text-stone-900 tracking-tight">
              Sentence AI Vulnerability Heatmap
            </h4>
            <p className="text-[11.5px] text-stone-500 font-medium">Click any flagged sentence to inspect and swap instant rewrites.</p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5 text-red-700">
            <span className="w-2 h-2 rounded-full bg-red-500" /> High Risk (&gt;70%)
          </span>
          <span className="flex items-center gap-1.5 text-amber-700">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Medium Risk
          </span>
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Human Passed
          </span>
        </div>
      </div>

      {/* Heatmap Interactive Text */}
      <div className="text-[13px] leading-relaxed p-4 rounded-md bg-stone-50/50 border border-stone-200 min-h-[120px] font-sans">
        {sentences.map((item) => (
          <span
            key={item.id}
            onClick={() => setSelectedSentence(item)}
            className={`inline cursor-pointer border-b px-1 py-0.5 rounded transition-all duration-200 mx-0.5 ${getScoreColor(
              item.score
            )}`}
            title={`Click to rewrite (${item.score}% AI Risk)`}
          >
            {item.text}
          </span>
        ))}
      </div>

      {/* Selected Sentence Rewrite Inspector */}
      {selectedSentence && (
        <div className="rounded-lg border border-ink-200 bg-ink-50/50 p-4 space-y-3 animate-fade-in shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-bold text-stone-900">Selected Sentence:</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  getScoreBadge(selectedSentence.score).color
                }`}
              >
                {selectedSentence.score}% AI — {getScoreBadge(selectedSentence.score).label}
              </span>
            </div>
            <button
              onClick={() => setSelectedSentence(null)}
              className="text-[11.5px] font-semibold text-stone-500 hover:text-stone-900"
            >
              Close
            </button>
          </div>

          <p className="text-[12.5px] font-medium text-stone-800 bg-white p-3 rounded-md border border-stone-200 shadow-xs">
            "{selectedSentence.text.trim()}"
          </p>

          <div className="space-y-2">
            <span className="text-[11.5px] font-bold text-ink-700 flex items-center gap-1">
              <RefreshCw size={12} /> Instant Alternative Rewrites:
            </span>

            <div className="space-y-1.5">
              {selectedSentence.alternatives.map((alt, i) => (
                <div
                  key={i}
                  onClick={() => {
                    onReplaceSentence(selectedSentence.text, alt);
                    setSelectedSentence(null);
                  }}
                  className="group flex items-center justify-between rounded-md border border-stone-200 bg-white p-3 hover:border-ink-300 hover:bg-ink-50/80 cursor-pointer transition-all text-[12px] shadow-xs"
                >
                  <span className="text-stone-800 font-medium group-hover:text-ink-950 transition-colors">{alt}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-ink-700 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                    <Check size={12} /> Swap Text
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
