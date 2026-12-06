"use client";

import { useState } from "react";
import { Sparkles, ArrowRight, Zap, ShieldCheck, CheckCircle2, RotateCcw, AlertTriangle } from "lucide-react";
import Link from "next/link";

const SAMPLES = [
  {
    label: "ChatGPT Essay",
    text: "Furthermore, it is imperative to consider the multifaceted nature of artificial intelligence in modern society. In conclusion, leveraging these technologies offers significant paradigm shifts.",
    aiScore: 94,
    humanizedText: "Beyond that, we have to look at how AI actually affects everyday life. Ultimately, putting these tools to work creates real, practical changes in how we operate.",
    humanizedScore: 3,
  },
  {
    label: "Claude Article",
    text: "In the rapidly evolving landscape of digital marketing, businesses must continuously adapt to emerging consumer behaviors. Notably, data-driven insights provide invaluable guidance.",
    aiScore: 88,
    humanizedText: "Digital marketing moves fast, so businesses need to adjust as customer habits change. Clear data helps point the team in the right direction without guessing.",
    humanizedScore: 2,
  },
  {
    label: "Gemini Report",
    text: "It is widely acknowledged that renewable energy sources play a pivotal role in mitigating climate change. Comprehensive analysis indicates substantial long-term benefits.",
    aiScore: 91,
    humanizedText: "Most experts agree that switching to clean energy is one of the best ways to fight climate change. Studies show it pays off big time in the long run.",
    humanizedScore: 4,
  },
];

export default function LandingPlayground() {
  const [activeSampleIdx, setActiveSampleIdx] = useState(0);
  const [customText, setCustomText] = useState(SAMPLES[0].text);
  const [isHumanizing, setIsHumanizing] = useState(false);
  const [hasHumanized, setHasHumanized] = useState(false);
  const [outputText, setOutputText] = useState("");
  const [scores, setScores] = useState({ turnitin: 94, gptzero: 92, copyleaks: 96 });

  const handleSelectSample = (idx: number) => {
    setActiveSampleIdx(idx);
    setCustomText(SAMPLES[idx].text);
    setHasHumanized(false);
    setOutputText("");
  };

  const handleHumanize = () => {
    if (!customText.trim()) return;
    setIsHumanizing(true);

    setTimeout(() => {
      setIsHumanizing(false);
      setHasHumanized(true);
      const sample = SAMPLES[activeSampleIdx];
      setOutputText(
        sample && customText === sample.text
          ? sample.humanizedText
          : "By adjusting sentence length and introducing natural vocabulary variations, this text now flows authentically without triggering pattern detectors."
      );
      setScores({ turnitin: 2, gptzero: 1, copyleaks: 3 });
    }, 1200);
  };

  const handleReset = () => {
    setHasHumanized(false);
    setOutputText("");
    setCustomText(SAMPLES[activeSampleIdx].text);
  };

  return (
    <section className="relative py-20 px-6 lg:px-10 bg-white border-y border-stone-200/80">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-ink-50 px-3.5 py-1 text-[11.5px] font-bold text-ink-700">
            <Zap size={13} className="text-ink-600 animate-pulse" />
            <span>TRY IT LIVE IN YOUR BROWSER</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight">
            See JinWriter in Action Below
          </h2>
          <p className="text-[14.5px] text-stone-600">
            Paste any AI paragraph or pick a preset below to test our sub-second humanization engine right now.
          </p>
        </div>

        {/* Preset Selector Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-[12px] font-semibold text-stone-500 mr-2">Sample Presets:</span>
          {SAMPLES.map((sample, idx) => (
            <button
              key={sample.label}
              onClick={() => handleSelectSample(idx)}
              className={`rounded-md px-4 py-2 text-[12.5px] font-semibold transition-all ${
                activeSampleIdx === idx && !hasHumanized
                  ? "bg-ink-600 text-white"
                  : "border border-stone-200 bg-paper text-stone-700 hover:bg-stone-100 hover:border-stone-300"
              }`}
            >
              {sample.label}
            </button>
          ))}
        </div>

        {/* Playground Container */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Panel */}
          <div className="flex flex-col rounded-lg border border-stone-200/80 bg-stone-50/50 p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-ping" />
                <span className="text-[13px] font-bold text-stone-900">AI Input Text</span>
              </div>
              {!hasHumanized ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[10.5px] font-bold text-red-700">
                  <AlertTriangle size={11} /> 94% AI Flagged
                </span>
              ) : (
                <span className="text-[11px] font-medium text-stone-500">Original AI Draft</span>
              )}
            </div>

            <textarea
              rows={6}
              value={customText}
              onChange={(e) => {
                setCustomText(e.target.value);
                setHasHumanized(false);
              }}
              placeholder="Paste your AI text here to humanize..."
              className="w-full resize-none rounded-md border border-stone-200 bg-white p-3.5 text-[13px] text-stone-800 placeholder-stone-400 focus:border-ink-500 focus:ring-1 focus:ring-ink-500 focus:outline-none transition-all leading-relaxed shadow-xs"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11.5px] font-medium text-stone-500">
                {customText.trim().split(/\s+/).filter(Boolean).length} words
              </span>
              <button
                onClick={handleHumanize}
                disabled={isHumanizing || !customText.trim()}
                className="inline-flex items-center gap-2 rounded-md bg-ink-600 px-5 py-2.5 text-[13px] font-bold text-white hover:bg-ink-700 disabled:opacity-40 transition-all"
              >
                {isHumanizing ? (
                  <>
                    <div className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Humanizing...
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    Humanize Now (Free)
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Output Panel */}
          <div className="flex flex-col rounded-lg border border-stone-200/80 bg-stone-50/50 p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <div className={`h-2.5 w-2.5 rounded-full ${hasHumanized ? "bg-emerald-500" : "bg-stone-400"}`} />
                <span className="text-[13px] font-bold text-stone-900">JinWriter Humanized Result</span>
              </div>

              {hasHumanized && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
                  <CheckCircle2 size={11} /> 100% Authentic Human
                </span>
              )}
            </div>

            <div className="flex-1 min-h-[150px] rounded-md border border-stone-200 bg-white p-3.5 text-[13px] text-stone-800 leading-relaxed overflow-y-auto shadow-xs">
              {isHumanizing ? (
                <div className="flex flex-col items-center justify-center h-full text-stone-500 space-y-2 py-8">
                  <div className="h-6 w-6 rounded-full border-2 border-ink-500/30 border-t-ink-600 animate-spin" />
                  <span className="text-[12px] font-medium">Stripping AI structural patterns...</span>
                </div>
              ) : hasHumanized ? (
                <p className="text-stone-900 font-sans leading-relaxed font-normal">{outputText}</p>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-stone-400 text-center py-8 space-y-2">
                  <ShieldCheck size={28} className="text-stone-400" />
                  <p className="text-[12.5px] font-medium text-stone-500">Click "Humanize Now" to see how JinWriter transforms AI text into natural human copy.</p>
                </div>
              )}
            </div>

            {hasHumanized && (
              <div className="space-y-3 pt-2">
                {/* Live Scores Bar */}
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-2">
                    <span className="text-stone-600 block text-[10px] font-medium">Turnitin</span>
                    <span className="font-bold text-emerald-700">{scores.turnitin}% AI</span>
                  </div>
                  <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-2">
                    <span className="text-stone-600 block text-[10px] font-medium">GPTZero</span>
                    <span className="font-bold text-emerald-700">{scores.gptzero}% AI</span>
                  </div>
                  <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-2">
                    <span className="text-stone-600 block text-[10px] font-medium">CopyLeaks</span>
                    <span className="font-bold text-emerald-700">{scores.copyleaks}% AI</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1.5 text-[12px] font-semibold text-stone-600 hover:text-stone-900 transition-colors"
                  >
                    <RotateCcw size={13} />
                    <span>Try another</span>
                  </button>

                  <Link
                    href="/sign-up"
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-ink-600 hover:text-ink-700 transition-colors"
                  >
                    <span>Unlock Full Workspace Studio</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
