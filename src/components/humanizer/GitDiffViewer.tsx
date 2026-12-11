"use client";

import { useState } from "react";
import { GitCompare, Check, RotateCcw } from "lucide-react";

interface GitDiffViewerProps {
  originalText: string;
  humanizedText: string;
  onRestoreOriginal: (original: string) => void;
}

export default function GitDiffViewer({
  originalText,
  humanizedText,
  onRestoreOriginal,
}: GitDiffViewerProps) {
  if (!originalText.trim() || !humanizedText.trim()) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center rounded-lg bg-white border border-stone-200">
        <GitCompare size={24} className="text-stone-400 mb-3" />
        <p className="text-[0.875rem] text-stone-900 font-bold">No comparison available</p>
        <p className="text-[0.8125rem] text-stone-500 mt-1 max-w-sm">Humanize your text in the editor first to see the before and after transformation here.</p>
      </div>
    );
  }

  const origWords = originalText.trim().split(/\s+/);
  const humWords = humanizedText.trim().split(/\s+/);

  return (
    <div className="flex flex-col rounded-lg border border-stone-200 bg-white h-full shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 bg-stone-50/50">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-ink-50 text-ink-600 border border-ink-200">
            <GitCompare size={16} />
          </div>
          <div>
            <h4 className="text-[0.9375rem] font-bold text-stone-900 flex items-center gap-2">
              Before & After Comparison
            </h4>
            <p className="text-[0.75rem] text-stone-500">Highlighted words were rewritten by the Jin engine.</p>
          </div>
        </div>

        <button
          onClick={() => onRestoreOriginal(originalText)}
          className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-[0.75rem] font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-all shadow-sm"
        >
          <RotateCcw size={14} />
          <span>Restore Original</span>
        </button>
      </div>

      {/* Side-by-Side Diff Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-stone-200 flex-1 overflow-hidden">
        {/* Original AI Input (Red Deletions) */}
        <div className="flex flex-col h-full">
          <div className="flex items-center px-6 py-3 border-b border-stone-200 bg-stone-50/80">
            <span className="text-[0.75rem] font-bold text-stone-500 uppercase tracking-wider">BEFORE (AI-GENERATED)</span>
          </div>
          <div className="p-6 overflow-y-auto font-mono text-[0.8125rem] leading-relaxed text-stone-700 h-full bg-white">
            {origWords.map((word, i) => {
              const isChanged = !humWords.includes(word);
              return (
                <span
                  key={i}
                  className={`inline-block mr-1 rounded-sm ${
                    isChanged ? "bg-red-100 text-red-800 line-through px-0.5" : ""
                  }`}
                >
                  {word}{" "}
                </span>
              );
            })}
          </div>
        </div>

        {/* Humanized Output (Green Additions) */}
        <div className="flex flex-col h-full">
          <div className="flex items-center px-6 py-3 border-b border-stone-200 bg-emerald-50/50">
            <span className="text-[0.75rem] font-bold text-emerald-700 uppercase tracking-wider">AFTER (HUMANIZED)</span>
          </div>
          <div className="p-6 overflow-y-auto font-mono text-[0.8125rem] leading-relaxed text-stone-800 h-full bg-emerald-50/10">
            {humWords.map((word, i) => {
              const isAdded = !origWords.includes(word);
              return (
                <span
                  key={i}
                  className={`inline-block mr-1 rounded-sm ${
                    isAdded ? "bg-emerald-100 text-emerald-800 font-semibold px-0.5" : ""
                  }`}
                >
                  {word}{" "}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
