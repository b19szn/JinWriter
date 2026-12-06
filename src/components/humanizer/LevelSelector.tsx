"use client";

import { HUMANIZER_LEVELS } from "@/lib/constants";

interface LevelSelectorProps {
  selectedLevel: number;
  onLevelChange: (level: number) => void;
}

export default function LevelSelector({ selectedLevel, onLevelChange }: LevelSelectorProps) {
  const currentDescription =
    HUMANIZER_LEVELS.find((l) => l.level === selectedLevel)?.description || "";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <span className="text-[12px] font-medium text-stone-500 mr-2 hidden xl:inline">Level</span>
        <div className="flex items-center gap-1">
          {HUMANIZER_LEVELS.map(({ level }) => (
            <button
              key={level}
              onClick={() => onLevelChange(level)}
              className={`flex h-7 w-7 items-center justify-center rounded-md text-[12px] font-medium transition-all duration-200 ${
                selectedLevel === level
                  ? "bg-ink-700 text-white shadow-sm"
                  : "text-stone-500 hover:text-stone-900 hover:bg-stone-100"
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
