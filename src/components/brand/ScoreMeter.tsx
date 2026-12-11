interface ScoreMeterProps {
  /** 0–100 */
  value: number;
  /** "human": higher is better (green). "ai": higher is worse (red). */
  mode?: "human" | "ai";
  size?: "sm" | "md";
}

export function scoreTone(value: number, mode: "human" | "ai" = "human") {
  const human = mode === "human" ? value : 100 - value;
  if (human >= 80) return { bar: "bg-emerald-600", text: "text-emerald-700", hex: "#059669" };
  if (human >= 50) return { bar: "bg-amber-500", text: "text-amber-700", hex: "#d97706" };
  return { bar: "bg-rose-600", text: "text-rose-700", hex: "#e11d48" };
}

/** Linear AI ↔ Human meter. JinWriter's score visual (replaces a circular gauge). */
export default function ScoreMeter({ value, mode = "human", size = "md" }: ScoreMeterProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const tone = scoreTone(clamped, mode);
  const track = size === "sm" ? "h-1.5" : "h-2.5";

  return (
    <div className="w-full">
      <div className={`relative w-full ${track} rounded-full bg-stone-200/80 overflow-hidden`}>
        <div
          className={`absolute inset-y-0 left-0 rounded-full ${tone.bar}`}
          style={{
            width: `${clamped}%`,
            transition: "width 0.9s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.4s ease",
          }}
        />
        {/* threshold ticks */}
        <span className="absolute inset-y-0 left-1/2 w-px bg-paper/90" />
        <span className="absolute inset-y-0 left-[80%] w-px bg-paper/90" />
      </div>
      {size === "md" && (
        <div className="mt-1.5 flex justify-between text-[0.65625rem] font-medium uppercase tracking-wider text-stone-400">
          <span>{mode === "human" ? "AI" : "Human"}</span>
          <span>{mode === "human" ? "Human" : "AI"}</span>
        </div>
      )}
    </div>
  );
}
