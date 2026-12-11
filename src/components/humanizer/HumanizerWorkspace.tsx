"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Check, Copy, GitCompare, Loader2, PenLine, RotateCcw, ShieldCheck, Sparkles, X } from "lucide-react";
import TextEditor from "./TextEditor";
import DetectionScore from "./DetectionScore";
import GitDiffViewer from "./GitDiffViewer";
import { scanText } from "@/lib/detector/client";
import type { DetectionResult } from "@/lib/detector/shared";
import { humanizeText } from "@/lib/humanizer/client";
import { HUMANIZE_MIN_WORDS, MODES, STRENGTHS, type HumanizeMode, type HumanizeStrength } from "@/lib/humanizer/shared";

interface Output {
  text: string;
  source: string;
  before: number;
  after: number;
  kept: number;
  total: number;
}

const countWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

export default function HumanizerWorkspace() {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [inputText, setInputText] = useState("");
  const [mode, setMode] = useState<HumanizeMode>("academic");
  const [strength, setStrength] = useState<HumanizeStrength>("balanced");
  const [output, setOutput] = useState<Output | null>(null);
  const [outputText, setOutputText] = useState("");
  const [isHumanizing, setIsHumanizing] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<{ message: string; upgrade?: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<"editor" | "compare">("editor");
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [detectionScore, setDetectionScore] = useState<number | null>(null);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [scanError, setScanError] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  const resetScan = () => {
    setDetectionScore(null);
    setDetection(null);
    setScanError("");
  };

  const handleHumanize = async () => {
    if (!inputText.trim() || isHumanizing) return;
    if (countWords(inputText) < HUMANIZE_MIN_WORDS) {
      setError({ message: `Add a little more text. The humanizer needs at least ${HUMANIZE_MIN_WORDS} words.` });
      return;
    }
    setError(null);
    setIsHumanizing(true);
    setProgress(null);
    resetScan();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const source = inputText;
    const r = await humanizeText(source, mode, strength, (done, total) => setProgress({ done, total }), ctrl.signal);
    abortRef.current = null;
    setIsHumanizing(false);
    setProgress(null);
    if (!r.ok) {
      if (r.error !== "Cancelled.") setError({ message: r.error, upgrade: r.upgrade });
      return;
    }
    setOutput({ text: r.text, source, before: r.before, after: r.after, kept: r.kept, total: r.total });
    setOutputText(r.text);
    startTransition(() => router.refresh()); // update the usage counter in the header
  };

  // The AI check looks at the humanized text once there is one, otherwise at the input.
  const scanTarget = outputText.trim() ? outputText : inputText;
  const handleScan = async () => {
    if (!scanTarget.trim()) return;
    setIsScanning(true);
    resetScan();
    const r = await scanText(scanTarget);
    setIsScanning(false);
    if (!r.ok) {
      setScanError(r.error);
      return;
    }
    setDetection(r.result);
    setDetectionScore(r.result.human);
    startTransition(() => router.refresh());
  };

  const copyOutput = async () => {
    await navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const humanizeAgain = () => {
    setInputText(outputText);
    setOutput(null);
    setOutputText("");
    resetScan();
  };

  const modeInfo = MODES.find((m) => m.id === mode)!;
  const strengthInfo = STRENGTHS.find((s) => s.id === strength)!;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-paper">
      {/* Page header */}
      <div className="border-b border-stone-200/80 px-5 lg:px-8 py-5">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-[1.625rem] sm:text-[1.75rem] font-medium text-stone-900 leading-tight">AI Humanizer</h1>
              <p className="mt-1 text-[0.875rem] text-stone-500">
                Rewrite AI-generated text so it reads naturally, without changing what it says. Citations, quotes, numbers and data stay exactly as they are.
              </p>
            </div>
            <div className="inline-flex rounded-full border border-stone-200 bg-white/70 p-1">
              {([
                ["editor", "Humanize", PenLine],
                ["compare", "Compare", GitCompare],
              ] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[0.8125rem] transition-colors ${
                    activeTab === id ? "bg-ink-700 text-white font-medium" : "text-stone-500 hover:text-stone-900"
                  }`}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Settings */}
          <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
            <div>
              <span className="mb-1.5 block text-[0.71875rem] font-medium uppercase tracking-wider text-stone-400">Writing style</span>
              <div className="flex flex-wrap gap-1.5">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-[0.8125rem] transition-colors ${
                      mode === m.id ? "border-ink-700 bg-ink-700 text-white font-medium" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[0.75rem] text-stone-500">{modeInfo.hint}</p>
            </div>
            <div>
              <span className="mb-1.5 block text-[0.71875rem] font-medium uppercase tracking-wider text-stone-400">Rewrite strength</span>
              <div className="inline-flex rounded-full border border-stone-200 bg-white p-1">
                {STRENGTHS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStrength(s.id)}
                    className={`rounded-full px-3.5 py-1 text-[0.8125rem] transition-colors ${
                      strength === s.id ? "bg-ink-700 text-white font-medium" : "text-stone-500 hover:text-stone-900"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[0.75rem] text-stone-500">{strengthInfo.hint}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main area */}
      {activeTab === "editor" ? (
        <div className="flex-1 p-5 lg:p-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-5">
            {error && (
              <div role="alert" className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[0.84375rem] text-amber-950 animate-fade-in">
                <AlertTriangle size={17} className="mt-px shrink-0 text-amber-600" aria-hidden="true" />
                <p className="flex-1 leading-snug">
                  {error.message}{" "}
                  {error.upgrade && (
                    <Link href="/dashboard/billing#plans" className="font-semibold text-ink-700 underline underline-offset-2 hover:text-ink-800">
                      Upgrade your plan
                    </Link>
                  )}
                </p>
                <button type="button" onClick={() => setError(null)} className="text-amber-700 hover:text-amber-950" aria-label="Dismiss">
                  <X size={15} />
                </button>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Input */}
              <div className="flex min-h-[460px] flex-col">
                <TextEditor
                  text={inputText}
                  onTextChange={setInputText}
                  onHumanize={handleHumanize}
                  isHumanizing={isHumanizing}
                  onError={(message) => setError({ message })}
                />
              </div>

              {/* Output */}
              <section className="flex min-h-[460px] flex-col rounded-lg border border-stone-200 bg-white overflow-hidden shadow-[0_1px_0_var(--color-stone-200),0_20px_40px_-28px_rgba(28,25,23,0.25)]">
                <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-stone-50/50 px-6 py-5">
                  <h2 className="flex items-center gap-2 text-[1rem] font-semibold text-stone-900">
                    <ShieldCheck size={16} className="text-emerald-600" />
                    Humanized text
                  </h2>
                  {output && !isHumanizing && (
                    <span className="text-[0.75rem] text-stone-500" title="Quick estimate from the built-in detector. Click 'Check for AI' below for a full scan.">
                      AI estimate{" "}
                      <span className="font-semibold text-rose-700 tabular-nums">{output.before}%</span>
                      <ArrowRight size={12} className="mx-1 inline -mt-0.5" />
                      <span className={`font-semibold tabular-nums ${output.after < 38 ? "text-emerald-700" : output.after < 62 ? "text-amber-700" : "text-rose-700"}`}>
                        {output.after}%
                      </span>
                    </span>
                  )}
                </div>

                {isHumanizing ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                    <Loader2 size={28} className="animate-spin text-ink-600" />
                    <div className="w-full max-w-xs">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                        <div
                          className="h-full rounded-full bg-ink-600 transition-all duration-500"
                          style={{ width: `${progress && progress.total ? Math.max(8, (progress.done / progress.total) * 100) : 8}%` }}
                        />
                      </div>
                      <p className="mt-3 text-[0.8125rem] text-stone-600">
                        {progress && progress.total > 1
                          ? `Rewriting part ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
                          : "Rewriting your text…"}
                      </p>
                      <p className="mt-1 text-[0.71875rem] text-stone-400">Checking that every citation, number and quote stays the same.</p>
                    </div>
                    <button type="button" onClick={() => abortRef.current?.abort()} className="text-[0.78125rem] text-stone-500 hover:text-stone-900">
                      Cancel
                    </button>
                  </div>
                ) : output ? (
                  <>
                    <textarea
                      value={outputText}
                      onChange={(e) => setOutputText(e.target.value)}
                      className="flex-1 w-full min-h-[340px] resize-none bg-transparent px-8 py-7 font-heading text-[1.0625rem] leading-[1.75] text-stone-900 focus:outline-none"
                      spellCheck={false}
                      aria-label="Humanized text"
                    />
                    {output.kept > 0 && (
                      <p className="mx-6 mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[0.75rem] text-amber-900">
                        {output.kept} of {output.total} paragraph{output.total === 1 ? "" : "s"} could not be rewritten safely without changing the meaning, so {output.kept === 1 ? "it was" : "they were"} kept as written.
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50/80 px-6 py-4">
                      <span className="text-[0.75rem] text-stone-500">{countWords(outputText).toLocaleString("en-US")} words</span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={humanizeAgain}
                          className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-2 text-[0.75rem] font-medium text-stone-700 hover:bg-stone-100 transition-colors shadow-sm"
                          title="Move this result into the input box to humanize it again"
                        >
                          <RotateCcw size={14} /> Humanize again
                        </button>
                        <button
                          type="button"
                          onClick={copyOutput}
                          className="flex items-center gap-1.5 rounded-md bg-ink-700 px-4 py-2 text-[0.78125rem] font-semibold text-white hover:bg-ink-800 transition-colors"
                        >
                          {copied ? <Check size={14} /> : <Copy size={14} />}
                          {copied ? "Copied" : "Copy text"}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-stone-200 bg-stone-50">
                      <Sparkles size={24} className="text-ink-600" />
                    </div>
                    <p className="text-[0.875rem] font-semibold text-stone-900">Your humanized text will appear here</p>
                    <ol className="max-w-xs space-y-1 text-left text-[0.78125rem] text-stone-500">
                      <li>1. Paste your text on the left.</li>
                      <li>2. Choose a writing style and strength above.</li>
                      <li>
                        3. Click <span className="font-medium text-stone-700">Humanize Text</span>.
                      </li>
                    </ol>
                  </div>
                )}
              </section>
            </div>

            <DetectionScore
              score={detectionScore}
              result={detection}
              error={scanError}
              isScanning={isScanning}
              onScan={handleScan}
              target={outputText.trim() ? "humanized" : "input"}
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 p-5 lg:p-8 overflow-y-auto">
          <div className="mx-auto max-w-7xl">
            <GitDiffViewer
              originalText={output?.source ?? ""}
              humanizedText={outputText}
              onRestoreOriginal={(original) => {
                setInputText(original);
                setActiveTab("editor");
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
