"use client";

import { Cpu } from "lucide-react";

export interface LLMProvider {
  id: string;
  name: string;
  badge: string;
  iconColor: string;
  bestFor: string;
}

interface LLMProviderSelectorProps {
  selectedProvider: string;
  onProviderChange: (id: string) => void;
}

export default function LLMProviderSelector({
  selectedProvider,
  onProviderChange,
}: LLMProviderSelectorProps) {
  const providers: LLMProvider[] = [
    {
      id: "jin-v5",
      name: "Jin Engine v5.2",
      badge: "DEFAULT",
      iconColor: "text-ink-600",
      bestFor: "Best overall Turnitin & GPTZero bypass rate (99.8%)",
    },
    {
      id: "claude-sonnet",
      name: "Claude 3.5 Sonnet",
      badge: "ACADEMIC",
      iconColor: "text-amber-600",
      bestFor: "Ideal for research papers, essays & nuanced prose",
    },
    {
      id: "deepseek-r1",
      name: "DeepSeek R1 Reasoning",
      badge: "REASONING",
      iconColor: "text-ink-600",
      bestFor: "Deep mathematical, logical & technical humanizing",
    },
    {
      id: "gpt4o",
      name: "GPT-4o Omni",
      badge: "FAST",
      iconColor: "text-emerald-600",
      bestFor: "Ultra-fast execution for blog posts & marketing copy",
    },
  ];

  return (
    <div className="flex items-center gap-2">
      <label className="text-[12px] font-semibold text-stone-600 flex items-center gap-1">
        <Cpu size={14} className="text-ink-600" />
        <span className="hidden xl:inline">LLM Engine:</span>
      </label>
      <select
        value={selectedProvider}
        onChange={(e) => onProviderChange(e.target.value)}
        className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-[12px] font-bold text-stone-900 focus:border-ink-600 focus:ring-1 focus:ring-ink-600 focus:outline-none cursor-pointer shadow-xs"
      >
        {providers.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({p.badge})
          </option>
        ))}
      </select>
    </div>
  );
}
