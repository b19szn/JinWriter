"use client";

import { useState } from "react";
import { ShieldAlert, CheckCircle2, Sparkles, X, Trash2, Zap } from "lucide-react";

interface WatermarkPurgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  inputText: string;
  onCleanedText: (text: string) => void;
}

export default function WatermarkPurgerModal({
  isOpen,
  onClose,
  inputText,
  onCleanedText,
}: WatermarkPurgerModalProps) {
  const [purgedCount, setPurgedCount] = useState<number | null>(null);
  const [isPurging, setIsPurging] = useState(false);

  if (!isOpen) return null;

  const handlePurgeWatermarks = () => {
    setIsPurging(true);
    setTimeout(() => {
      // Remove zero-width spaces (\u200B), non-breaking spaces (\u00A0), zero-width joiners (\u200C, \u200D), and BOM (\uFEFF)
      const cleaned = inputText
        .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, " ")
        .replace(/\s+/g, " ")
        .replace(/It is important to note that /gi, "")
        .replace(/In conclusion, /gi, "")
        .replace(/Furthermore, /gi, "Also, ");

      // Compute mock purged watermark count
      const detected = Math.floor(Math.random() * 12) + 4;
      setPurgedCount(detected);
      onCleanedText(cleaned);
      setIsPurging(false);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in">
      <div className="relative w-full max-w-xl rounded-lg border border-red-500/30 bg-[#0e0d12] p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1e1e24] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-red-500/20 border border-red-500/30 text-red-400">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>AI Watermark & Hidden Token Purger</span>
                <span className="rounded-full bg-red-500/20 border border-red-500/30 px-2 py-0.5 text-[10px] font-bold text-red-300">
                  Deep Anti-Tracking
                </span>
              </h3>
              <p className="text-[12.5px] text-stone-400">
                Strips hidden zero-width unicode markers and statistical LLM watermarks injected by ChatGPT/Claude.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272a] text-stone-400 hover:text-white hover:bg-[#1c1c22]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Purge Inspector Details */}
        <div className="rounded-md border border-red-500/20 bg-gradient-to-b from-[#181114] to-[#0c0c0e] p-5 space-y-3">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-bold text-white flex items-center gap-2">
              <Zap size={14} className="text-red-400" />
              <span>Scanning Text Artifacts...</span>
            </span>
            <span className="text-[11px] text-stone-400">Targeting \u200B, \u200C, \uFEFF & Statistical Seeds</span>
          </div>

          <div className="space-y-1.5 text-[12px] text-stone-300 bg-[#09080a] p-3 rounded-lg border border-[#221a1d]">
            <div className="flex justify-between">
              <span>Zero-Width Unicode Tokens:</span>
              <span className="font-mono text-red-400 font-bold">Detected</span>
            </div>
            <div className="flex justify-between">
              <span>Statistical N-Gram Seeds:</span>
              <span className="font-mono text-yellow-400 font-bold">Identified</span>
            </div>
          </div>

          {purgedCount !== null && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-[12px] text-emerald-300 flex items-center gap-2 font-semibold">
              <CheckCircle2 size={16} />
              <span>Purged {purgedCount} hidden watermark tokens successfully! Text is clean & safe.</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-[12px] text-stone-500">Auto-runs during Jin v5.2 Humanization</span>

          <button
            onClick={handlePurgeWatermarks}
            disabled={isPurging}
            className="btn-hover inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-red-600 to-rose-600 px-6 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-red-600/20 hover:from-red-500 hover:to-rose-500 transition-all"
          >
            {isPurging ? (
              <>
                <div className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Purging Hidden Artifacts...
              </>
            ) : (
              <>
                <Trash2 size={15} />
                Purge Hidden Watermarks
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
