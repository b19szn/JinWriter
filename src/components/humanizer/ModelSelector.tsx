"use client";

import { ChevronDown } from "lucide-react";
import { MODELS } from "@/lib/constants";
import { useState } from "react";

interface ModelSelectorProps {
  selectedModel: string;
  onModelChange: (model: string) => void;
}

export default function ModelSelector({ selectedModel, onModelChange }: ModelSelectorProps) {
  const [showLegacyMenu, setShowLegacyMenu] = useState(false);

  return (
    <div className="flex items-center gap-1">
      <span className="text-[12px] font-medium text-stone-400 mr-2">Model</span>
      <div className="flex items-center rounded-lg border border-[#27272a] bg-[#111113] p-0.5">
        {MODELS.map((model, idx) => (
          <div key={model.id} className="relative flex items-center">
            {idx > 0 && <div className="w-px h-4 bg-[#27272a] mx-0.5" />}
            {model.id === "legacy" ? (
              <div className="relative">
                <button
                  onClick={() => setShowLegacyMenu(!showLegacyMenu)}
                  className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-[12px] font-medium transition-all duration-200 ${
                    selectedModel === model.id
                      ? "bg-white text-black"
                      : "text-stone-500 hover:text-stone-300"
                  }`}
                >
                  {model.label}
                  <ChevronDown size={12} />
                </button>
                {showLegacyMenu && (
                  <div className="absolute top-full right-0 mt-1 w-40 rounded-lg border border-[#27272a] bg-[#18181b] py-1 shadow-xl z-20">
                    <button
                      onClick={() => {
                        onModelChange("legacy");
                        setShowLegacyMenu(false);
                      }}
                      className="w-full px-3 py-2 text-left text-[12px] text-stone-400 hover:text-white hover:bg-[#27272a] transition-colors"
                    >
                      Jin 4.0 Legacy
                    </button>
                    <button
                      onClick={() => {
                        onModelChange("legacy");
                        setShowLegacyMenu(false);
                      }}
                      className="w-full px-3 py-2 text-left text-[12px] text-stone-400 hover:text-white hover:bg-[#27272a] transition-colors"
                    >
                      Jin 3.5 Classic
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => onModelChange(model.id)}
                className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-all duration-200 ${
                  selectedModel === model.id
                    ? "bg-white text-black shadow-[0_0_10px_rgba(255,255,255,0.1)]"
                    : "text-stone-500 hover:text-stone-300"
                }`}
              >
                {model.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
