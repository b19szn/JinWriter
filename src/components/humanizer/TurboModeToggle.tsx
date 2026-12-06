"use client";

import { Zap, ShieldCheck } from "lucide-react";

interface TurboModeToggleProps {
  isTurbo: boolean;
  onToggle: (turbo: boolean) => void;
}

export default function TurboModeToggle({ isTurbo, onToggle }: TurboModeToggleProps) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-stone-50 p-1 text-[12px] shadow-xs">
      <button
        onClick={() => onToggle(false)}
        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-all ${
          !isTurbo
            ? "bg-white text-stone-900 shadow-xs border border-stone-200"
            : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
        }`}
      >
        <ShieldCheck size={14} className={!isTurbo ? "text-ink-600" : "text-stone-400"} />
        <span>Standard (Jin 5.2)</span>
      </button>

      <button
        onClick={() => onToggle(true)}
        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition-all ${
          isTurbo
            ? "bg-ink-600 text-white shadow-xs"
            : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
        }`}
      >
        <Zap size={14} className="text-amber-300" />
        <span>Jin Turbo (Sub-1s)</span>
        <span className="rounded-full bg-amber-400 text-stone-900 px-1.5 py-0.2 text-[9px] font-extrabold">
          PRO
        </span>
      </button>
    </div>
  );
}
