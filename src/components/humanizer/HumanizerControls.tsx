"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { LEVELS, MODES, type HumanizeLevel, type HumanizeMode, type PublicHumanizerModel } from "@/lib/humanizer/shared";

// The settings strip at the top of the Humanizer card: rewrite level, model and writing style.
// Each row is a segmented radio group: arrow keys move the choice, Tab moves between rows.

interface Option<T> {
  value: T;
  label: React.ReactNode;
  /** Accessible name when the label is terse (e.g. a bare number). */
  name?: string;
  locked?: boolean;
}

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  onLocked,
  fill,
}: {
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
  onLocked?: (v: T) => void;
  /** Stretch options to fill the row (used for the 1–10 scale on phones). */
  fill?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = Math.max(0, options.findIndex((o) => o.value === value));

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    const jump = e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : null;
    if (!step && jump === null) return;
    e.preventDefault();
    let next = jump ?? i;
    // Skip locked options when stepping, so arrows only land on choices that can be used.
    for (let n = 0; n < options.length; n++) {
      if (jump === null) next = (next + step + options.length) % options.length;
      if (!options[next].locked) break;
      if (jump !== null) next = (next + 1) % options.length;
    }
    if (options[next].locked) return;
    refs.current[next]?.focus();
    onChange(options[next].value);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-stone-100 p-1 sm:shrink-0 ${fill ? "w-full sm:w-auto" : "w-fit"}`}
    >
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <button
            key={String(o.value)}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o.name}
            aria-disabled={o.locked || undefined}
            tabIndex={i === current ? 0 : -1}
            onClick={() => (o.locked ? onLocked?.(o.value) : onChange(o.value))}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[0.8125rem] transition-colors ${
              fill ? "min-w-0 flex-1 px-0 sm:w-8 sm:flex-none" : ""
            } ${
              selected
                ? "bg-white font-semibold text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.12),0_0_0_1px_rgba(28,25,23,0.06)]"
                : o.locked
                  ? "text-stone-400 hover:text-stone-600"
                  : "text-stone-500 hover:bg-white/60 hover:text-stone-900"
            }`}
          >
            {o.locked && <Lock size={12} aria-hidden="true" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Row({ label, children, hint }: { label: string; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
      <span className="w-14 shrink-0 text-[0.8125rem] font-medium text-stone-600 sm:flex sm:h-10 sm:items-center" aria-hidden="true">
        {label}
      </span>
      {/* The hint sits beside the control when there's room and wraps under it when there isn't. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1.5">
        {children}
        {hint && <p className="min-w-[13rem] flex-1 text-[0.78125rem] leading-snug text-stone-500 sm:py-0.5" aria-live="polite">{hint}</p>}
      </div>
    </div>
  );
}

export default function HumanizerControls({
  level,
  onLevel,
  models,
  model,
  onModel,
  mode,
  onMode,
}: {
  level: HumanizeLevel;
  onLevel: (l: HumanizeLevel) => void;
  models: PublicHumanizerModel[];
  model: string | null;
  onModel: (id: string) => void;
  mode: HumanizeMode;
  onMode: (m: HumanizeMode) => void;
}) {
  // A free user who clicks a paid-only model sees why it's locked, without it being selected.
  const [peek, setPeek] = useState<string | null>(null);
  const peeked = models.find((m) => m.id === peek);
  const selectedModel = models.find((m) => m.id === model);

  return (
    <div className="space-y-3.5 border-b border-stone-200 px-5 py-5 sm:px-6">
      <Row label="Level" hint={LEVELS[level - 1].hint}>
        <Segmented
          label="Rewrite level, 1 is the lightest and 10 the deepest"
          options={LEVELS.map((l) => ({ value: l.level, label: l.level, name: `Level ${l.level}` }))}
          value={level}
          onChange={onLevel}
          fill
        />
      </Row>

      {models.length > 0 && (
        <Row
          label="Model"
          hint={
            peeked ? (
              <>
                {peeked.name} is on paid plans.{" "}
                <Link href="/dashboard/billing#plans" className="font-medium text-ink-700 underline underline-offset-2 hover:text-ink-800">
                  Upgrade to use it
                </Link>
              </>
            ) : (
              selectedModel?.tagline
            )
          }
        >
          <Segmented
            label="Humanizer model"
            options={models.map((m) => ({ value: m.id, label: m.name, locked: m.locked, name: m.locked ? `${m.name}, paid plans only` : undefined }))}
            value={model}
            onChange={(id) => {
              setPeek(null);
              onModel(id);
            }}
            onLocked={(id) => setPeek(id)}
          />
        </Row>
      )}

      <Row label="Style" hint={MODES.find((m) => m.id === mode)?.hint}>
        <Segmented label="Writing style" options={MODES.map((m) => ({ value: m.id, label: m.label }))} value={mode} onChange={onMode} />
      </Row>
    </div>
  );
}
