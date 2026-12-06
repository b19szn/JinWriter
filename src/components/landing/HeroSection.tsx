"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useState, useEffect } from "react";
import ScoreMeter, { scoreTone } from "@/components/brand/ScoreMeter";

type Phase = "ai" | "humanizing" | "human";

export default function HeroSection() {
  const [scoreDisplay, setScoreDisplay] = useState(20);
  const [phase, setPhase] = useState<Phase>("ai");

  // Animated demo cycle: AI detected → humanizing → human, then repeat
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let interval: ReturnType<typeof setInterval> | undefined;

    const cycle = () => {
      setPhase("ai");
      setScoreDisplay(20);
      timers.push(setTimeout(() => setPhase("humanizing"), 3000));
      timers.push(
        setTimeout(() => {
          setPhase("human");
          let current = 20;
          interval = setInterval(() => {
            current = Math.min(97, current + 2);
            setScoreDisplay(current);
            if (current >= 97) clearInterval(interval);
          }, 20);
        }, 5000)
      );
      timers.push(setTimeout(cycle, 10000));
    };

    cycle();
    return () => {
      timers.forEach(clearTimeout);
      if (interval) clearInterval(interval);
    };
  }, []);

  const tone = phase === "humanizing" ? scoreTone(60) : scoreTone(scoreDisplay);
  const scoreLabel =
    phase === "human" ? "Looks Human" : phase === "humanizing" ? "Humanizing..." : "AI Detected";

  return (
    <section className="relative overflow-hidden">
      {/* faint ruled-paper texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: "linear-gradient(to bottom, #e7e5e4 1px, transparent 1px)",
          backgroundSize: "100% 36px",
          maskImage: "linear-gradient(to bottom, black, transparent 75%)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent 75%)",
        }}
      />

      <div className="relative mx-auto max-w-5xl px-6 pt-16 pb-20 lg:px-10 lg:pt-24 lg:pb-28 text-center">
        {/* What's new pill */}
        <a
          href="#features"
          className="group inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 py-1 pl-1 pr-3 text-[12.5px] text-stone-600 hover:border-stone-300 transition-colors"
        >
          <span className="rounded-full bg-ink-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            New
          </span>
          Jin 5.2 Mini &amp; Pro are live
          <ArrowRight size={13} className="text-stone-400 group-hover:translate-x-0.5 transition-transform" />
        </a>

        <h1 className="mt-8 text-[42px] sm:text-[56px] lg:text-[72px] font-medium text-stone-900 leading-[1.02]">
          Your words,
          <br />
          <em className="italic text-ink-700">minus the robot accent.</em>
        </h1>

        <p className="mt-6 text-[16px] sm:text-[18px] leading-relaxed text-stone-600 max-w-2xl mx-auto">
          JinWriter rewrites AI-generated drafts so they read naturally human and polished, and pass
          Turnitin, GPTZero &amp; Originality.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 rounded-full bg-ink-700 hover:bg-ink-800 px-7 py-3.5 text-[14.5px] font-semibold text-white transition-colors"
          >
            Start for Free
            <ArrowRight size={16} />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white/70 px-7 py-3.5 text-[14.5px] font-medium text-stone-800 hover:border-stone-400 hover:bg-white transition-colors"
          >
            Open Dashboard
          </Link>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {["Free plan available", "No credit card required", "Works instantly"].map((badge) => (
            <span key={badge} className="inline-flex items-center gap-1.5 text-[12.5px] text-stone-500">
              <Check size={14} className="text-ink-600" />
              {badge}
            </span>
          ))}
        </div>

        {/* Demo: a document card with a live verdict strip */}
        <div className="mt-16 mx-auto max-w-3xl text-left rounded-lg border border-stone-200 bg-white shadow-[0_1px_0_#e7e5e4,0_24px_48px_-24px_rgba(28,25,23,0.18)]">
          <div className="flex items-center justify-between border-b border-stone-100 px-6 py-3">
            <span className="text-[12px] font-medium uppercase tracking-wider text-stone-400">
              Deep Scan Analysis
            </span>
            <span className={`text-[12px] font-semibold transition-colors duration-500 ${tone.text}`}>
              {scoreLabel}
            </span>
          </div>

          <p className="px-6 py-5 font-heading text-[17px] leading-[1.7] text-stone-800">
            Studies indicate that consistent exercise significantly improves cognitive function over
            time. Regular physical activity enhances memory retention and promotes neuroplasticity. It
            reduces the risk of neurodegenerative diseases substantially. Furthermore, even moderate
            exercise has been shown to alleviate symptoms of anxiety and depression.
          </p>

          <div className="flex items-center gap-5 border-t border-stone-100 bg-stone-50/60 px-6 py-4 rounded-b-lg">
            <div className="shrink-0">
              <span className={`font-heading text-[30px] leading-none font-semibold tabular-nums ${tone.text}`}>
                {scoreDisplay}%
              </span>
              <span className="ml-1.5 text-[12px] text-stone-500">human</span>
            </div>
            <div className="flex-1">
              <ScoreMeter value={scoreDisplay} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
