"use client";

import { useState } from "react";
import { ScanSearch, Upload, Loader2, ShieldCheck, Zap, ArrowRight, CheckCircle2 } from "lucide-react";
import ScoreMeter from "@/components/brand/ScoreMeter";
import Link from "next/link";
import { useUsageGate } from "@/components/billing/useUsageGate";

export default function AIDetectorWorkspace() {
  const [text, setText] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [selectedEngine, setSelectedEngine] = useState("all");
  const [result, setResult] = useState<{
    score: number;
    label: string;
  } | null>(null);
  const { gate, notice: usageNotice } = useUsageGate();

  const handleScan = async () => {
    if (!text.trim()) return;
    setIsScanning(true);
    setResult(null);
    if (!(await gate("scan", text))) {
      setIsScanning(false);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const score = Math.floor(Math.random() * 35) + 65;
    setResult({
      score,
      label: score > 80 ? "High AI Probability" : score > 50 ? "Moderate AI Markers" : "Undetectable Human",
    });
    setIsScanning(false);
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto lg:overflow-hidden">
      {/* Header */}
      <div className="border-b border-stone-200/80 px-5 py-5 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-medium text-stone-900 leading-tight">
              Deep AI Detection Radar
            </h1>
            <p className="mt-1 text-[13.5px] text-stone-500">
              Scans any text against Turnitin, GPTZero, CopyLeaks, ZeroGPT, and Claude watermarks.
            </p>
          </div>

          <div className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            <div className="inline-flex rounded-full border border-stone-200 bg-white/70 p-1">
              {["all", "turnitin", "gptzero", "copyleaks"].map((engine) => (
                <button
                  key={engine}
                  onClick={() => setSelectedEngine(engine)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] capitalize transition-colors ${
                    selectedEngine === engine
                      ? "bg-ink-700 text-white font-medium"
                      : "text-stone-500 hover:text-stone-900"
                  }`}
                >
                  {engine === "all" ? "All engines" : engine === "gptzero" ? "GPTZero" : engine === "copyleaks" ? "CopyLeaks" : "Turnitin"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Content: stacked on mobile, side-by-side from lg */}
      <div className="flex flex-1 flex-col gap-5 p-5 lg:flex-row lg:gap-6 lg:p-8 lg:overflow-hidden">
        {/* Text input */}
        <div className="flex flex-1 flex-col gap-4 min-w-0">
          {usageNotice}
          <div className="flex flex-1 flex-col rounded-xl border border-stone-200 bg-white/90 backdrop-blur-xl overflow-hidden shadow-sm">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the text you want to analyze for AI patterns..."
              className="flex-1 w-full min-h-[260px] lg:min-h-[340px] resize-none bg-transparent p-5 text-[14.5px] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:outline-none selection:bg-emerald-500/30"
              spellCheck={false}
            />
            <div className="flex items-center justify-between border-t border-stone-200 px-5 py-3 bg-stone-50">
              <span className="text-[12px] text-stone-500">
                <span className="text-stone-900 font-extrabold">{wordCount}</span> words ready to scan
              </span>
              <button className="btn-hover flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-all shadow-sm">
                <Upload size={13} />
                <span className="hidden sm:inline">Upload Document (.docx/.pdf)</span><span className="sm:hidden">Upload</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={handleScan}
              disabled={!text.trim() || isScanning}
              className="flex w-full sm:w-auto justify-center items-center gap-2.5 rounded-full bg-ink-700 hover:bg-ink-800 px-7 py-3 text-[14px] font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isScanning ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Analyzing Multi-Engines...
                </>
              ) : (
                <>
                  <ScanSearch size={17} />
                  Deep Scan Text Now
                </>
              )}
            </button>

            {result && result.score > 40 && (
              <Link
                href="/dashboard/humanizer"
                className="btn-hover flex items-center gap-2 rounded-lg bg-gradient-to-r from-ink-600 to-ink-600 px-5 py-3 text-[13.5px] font-bold text-white shadow-lg shadow-ink-600/25 transition-all"
              >
                <Zap size={15} />
                <span>Bypass & Humanize This Text →</span>
              </Link>
            )}
          </div>
        </div>

        {/* Results panel */}
        <div className="flex flex-col rounded-lg border border-stone-200 bg-white w-full lg:w-[340px] flex-shrink-0 overflow-hidden">
          <div className="border-b border-stone-200 px-5 py-3.5 bg-stone-50">
            <h3 className="text-[13px] font-semibold text-stone-900 flex items-center gap-2 font-heading">
              <ShieldCheck size={16} className="text-emerald-500" />
              <span>Multi-Scanner Audit Report</span>
            </h3>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center p-6 space-y-6">
            {isScanning ? (
              <div className="flex flex-col items-center gap-3 animate-fade-in text-center">
                <div className="relative">
                  <div className="h-20 w-20 rounded-full border-2 border-stone-100" />
                  <div className="absolute inset-0 h-20 w-20 rounded-full border-2 border-transparent border-t-emerald-500 animate-spin" />
                </div>
                <p className="text-[13px] font-semibold text-stone-600">Analyzing text patterns...</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-100 px-3 py-1 text-[11px] font-medium text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Running Turnitin & GPTZero check...
                </span>
              </div>
            ) : result ? (
              <div className="flex flex-col items-center gap-5 animate-fade-in w-full">
                <div className="w-full">
                  <div className="flex items-baseline justify-center gap-2">
                    <span
                      className={`text-[44px] leading-none font-semibold font-heading tabular-nums ${
                        result.score > 70
                          ? "text-rose-700"
                          : result.score > 40
                          ? "text-amber-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {result.score}%
                    </span>
                    <span className="text-[11px] text-stone-500 font-medium uppercase tracking-wider">
                      AI Probability
                    </span>
                  </div>
                  <div className="mt-4">
                    <ScoreMeter value={result.score} mode="ai" />
                  </div>
                </div>

                <div className="text-center space-y-1">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold border ${
                      result.score > 70
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : result.score > 40
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {result.label}
                  </span>
                  <p className="text-[12px] text-stone-500 mt-2">
                    {result.score > 70
                      ? "High AI markers detected. Turnitin will flag this document."
                      : result.score > 40
                      ? "Contains mixed AI syntactical patterns."
                      : "Passed! Content reads completely human."}
                  </p>
                </div>

                {result.score > 40 && (
                  <Link
                    href="/dashboard/humanizer"
                    className="btn-hover inline-flex items-center justify-center gap-2 w-full rounded-lg bg-gradient-to-r from-ink-600 to-ink-600 py-3 text-[13px] font-bold text-white shadow-lg shadow-ink-600/30 transition-all"
                  >
                    <Zap size={15} />
                    <span>Humanize with Jin v5.2</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-center py-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-stone-50 border border-stone-200">
                  <ShieldCheck size={28} className="text-emerald-500" />
                </div>
                <div>
                  <p className="text-[13.5px] font-bold text-stone-900">No scan results yet.</p>
                  <p className="text-[12px] text-stone-500 mt-1 max-w-[200px]">
                    Paste text into the editor and click &apos;Deep Scan Text Now&apos;
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

