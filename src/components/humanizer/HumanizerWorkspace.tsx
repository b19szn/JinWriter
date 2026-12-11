"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, BookOpen, Check, Copy, GitCompare, Loader2, PenLine, RotateCcw, Sparkles, X } from "lucide-react";
import TextEditor from "./TextEditor";
import DetectionScore from "./DetectionScore";
import GitDiffViewer from "./GitDiffViewer";
import HumanizerControls from "./HumanizerControls";
import { scanText } from "@/lib/detector/client";
import type { DetectionResult } from "@/lib/detector/shared";
import { humanizeText } from "@/lib/humanizer/client";
import {
  DEFAULT_LEVEL,
  HUMANIZE_MIN_WORDS,
  isLevel,
  isMode,
  type HumanizeLevel,
  type HumanizeMode,
  type PublicHumanizerModel,
} from "@/lib/humanizer/shared";

interface Output {
  text: string;
  source: string;
  before: number;
  after: number;
  kept: number;
  total: number;
}

const countWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const PREFS_KEY = "jw_humanizer";

const HOW_TO = [
  ["Paste your text", "Paste or upload the AI-written text you want to rewrite, at least 15 words."],
  ["Pick a level", "Lower levels keep more of your wording. Higher levels rewrite more deeply. Level 6 suits most text."],
  ["Choose a model and style", "Pick the model, and the style that matches where the text is going: an essay, a paper, a blog post."],
  ["Humanize and check", "Click Humanize, then Check for AI. Still too AI-like? Humanize again or raise the level."],
] as const;

export default function HumanizerWorkspace({ models, defaultModel }: { models: PublicHumanizerModel[]; defaultModel: string | null }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [inputText, setInputText] = useState("");
  const [level, setLevel] = useState<HumanizeLevel>(DEFAULT_LEVEL);
  const [model, setModel] = useState<string | null>(defaultModel);
  const [mode, setMode] = useState<HumanizeMode>("academic");
  const [output, setOutput] = useState<Output | null>(null);
  const [outputText, setOutputText] = useState("");
  const [isHumanizing, setIsHumanizing] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<{ message: string; upgrade?: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<"editor" | "compare">("editor");
  const [showHelp, setShowHelp] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [detectionScore, setDetectionScore] = useState<number | null>(null);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [scanError, setScanError] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  // Remember the last level, model and style on this device. Restored after the first render so
  // server and client markup match.
  const restored = useRef(false);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
      /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from localStorage */
      if (isLevel(p.level)) setLevel(p.level);
      if (isMode(p.mode)) setMode(p.mode);
      if (models.some((m) => m.id === p.model && !m.locked)) setModel(p.model);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {}
    restored.current = true;
  }, [models]);
  useEffect(() => {
    if (!restored.current) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ level, model, mode }));
    } catch {}
  }, [level, model, mode]);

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
    const r = await humanizeText(source, mode, level, model, (done, total) => setProgress({ done, total }), ctrl.signal);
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

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-paper">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Page header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[1.75rem] font-medium leading-tight text-stone-900 sm:text-[2rem]">Humanizer</h1>
              <button
                type="button"
                onClick={() => setShowHelp((s) => !s)}
                aria-expanded={showHelp}
                aria-controls="humanizer-help"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 text-[0.78125rem] font-medium text-stone-700 transition-colors hover:border-stone-300 hover:text-stone-900"
              >
                <BookOpen size={14} aria-hidden="true" />
                How to use
              </button>
            </div>
            <p className="mt-1 text-[0.875rem] text-stone-500">
              Paste your AI-generated text and humanize it. Citations, quotes and numbers stay exactly as they are.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-stone-200 bg-white/70 p-1" role="tablist" aria-label="View">
            {([
              ["editor", "Humanize", PenLine],
              ["compare", "Compare", GitCompare],
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[0.8125rem] transition-colors ${
                  activeTab === id ? "bg-ink-700 font-medium text-white" : "text-stone-500 hover:text-stone-900"
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </header>

        {showHelp && (
          <section id="humanizer-help" className="mt-5 rounded-2xl border border-stone-200/90 bg-white p-5 animate-fade-in sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">How to use the Humanizer</h2>
              <button type="button" onClick={() => setShowHelp(false)} className="-m-1 rounded-md p-1 text-stone-400 hover:text-stone-700" aria-label="Close how to use">
                <X size={16} />
              </button>
            </div>
            <ol className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_TO.map(([title, body], i) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-50 text-[0.75rem] font-semibold text-ink-700">{i + 1}</span>
                  <span>
                    <span className="block text-[0.84375rem] font-medium text-stone-900">{title}</span>
                    <span className="mt-0.5 block text-[0.78125rem] leading-relaxed text-stone-500">{body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {activeTab === "editor" ? (
          <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[0.84375rem] text-amber-950 animate-fade-in">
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

              {/* The editor card: settings, then input and output side by side. */}
              <section className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04),0_20px_40px_-32px_rgba(28,25,23,0.3)]">
                <HumanizerControls
                  level={level}
                  onLevel={setLevel}
                  models={models}
                  model={model}
                  onModel={setModel}
                  mode={mode}
                  onMode={setMode}
                />

                <div className="grid divide-y divide-stone-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                  <TextEditor
                    text={inputText}
                    onTextChange={setInputText}
                    onHumanize={handleHumanize}
                    isHumanizing={isHumanizing}
                    onError={(message) => setError({ message })}
                  />

                  {/* Output */}
                  <div className="flex min-h-[26rem] flex-col bg-stone-50/40">
                    <div className="flex min-h-12 items-center justify-between gap-3 px-5 pt-3 sm:px-6">
                      <h2 className="font-sans text-[0.8125rem] font-semibold tracking-normal text-stone-900">Humanized</h2>
                      {output && !isHumanizing && (
                        <span className="text-[0.75rem] text-stone-500" title="Quick estimate from the built-in detector. Use Check for AI for a full scan.">
                          AI estimate <span className="font-semibold tabular-nums text-rose-700">{output.before}%</span>
                          <ArrowRight size={12} className="mx-1 -mt-0.5 inline" aria-label="to" />
                          <span className={`font-semibold tabular-nums ${output.after < 38 ? "text-emerald-700" : output.after < 62 ? "text-amber-700" : "text-rose-700"}`}>
                            {output.after}%
                          </span>
                        </span>
                      )}
                    </div>

                    {isHumanizing ? (
                      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center" aria-live="polite">
                        <Loader2 size={26} className="animate-spin text-ink-600" aria-hidden="true" />
                        <div className="w-full max-w-xs">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/70">
                            <div
                              className="h-full rounded-full bg-ink-600 transition-all duration-500"
                              style={{ width: `${progress && progress.total ? Math.max(8, (progress.done / progress.total) * 100) : 8}%` }}
                            />
                          </div>
                          <p className="mt-3 text-[0.8125rem] text-stone-600">
                            {progress && progress.total > 1
                              ? `Rewriting part ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
                              : `Rewriting at level ${level}…`}
                          </p>
                          <p className="mt-1 text-[0.71875rem] text-stone-400">Checking that every citation, number and quote stays the same.</p>
                        </div>
                        <button type="button" onClick={() => abortRef.current?.abort()} className="text-[0.78125rem] text-stone-500 underline-offset-2 hover:text-stone-900 hover:underline">
                          Cancel
                        </button>
                      </div>
                    ) : output ? (
                      <>
                        <textarea
                          value={outputText}
                          onChange={(e) => setOutputText(e.target.value)}
                          className="min-h-[18rem] w-full flex-1 resize-none bg-transparent px-5 py-3 font-heading text-[1.0625rem] leading-[1.75] text-stone-900 focus:outline-none sm:px-6"
                          spellCheck={false}
                          aria-label="Humanized text"
                        />
                        {output.kept > 0 && (
                          <p className="mx-5 mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[0.75rem] text-amber-900 sm:mx-6">
                            {output.kept} of {output.total} paragraph{output.total === 1 ? "" : "s"} couldn&apos;t be rewritten safely without changing the meaning, so{" "}
                            {output.kept === 1 ? "it was" : "they were"} kept as written.
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-5 py-3 sm:px-6">
                          <span className="text-[0.75rem] tabular-nums text-stone-400">{countWords(outputText).toLocaleString("en-US")} words</span>
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={humanizeAgain}
                              className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[0.78125rem] font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
                              title="Move this result into the input box to humanize it again"
                            >
                              <RotateCcw size={14} aria-hidden="true" /> Humanize again
                            </button>
                            <button
                              type="button"
                              onClick={copyOutput}
                              className="flex h-10 items-center gap-1.5 rounded-full bg-ink-700 px-5 text-[0.84375rem] font-semibold text-white transition-colors hover:bg-ink-800"
                            >
                              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                              {copied ? "Copied" : "Copy"}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 pb-10 text-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink-600 shadow-[0_0_0_1px_rgba(28,25,23,0.08)]">
                          <Sparkles size={18} aria-hidden="true" />
                        </span>
                        <p className="text-[0.84375rem] font-medium text-stone-800">Your humanized text will appear here</p>
                        <p className="max-w-[17rem] text-[0.75rem] leading-relaxed text-stone-500">
                          Paste your text, pick a level and model above, then click <span className="font-medium text-stone-700">Humanize</span>.
                        </p>
                      </div>
                    )}
                    {/* Placeholder bar while there's no result, so both halves end on the same line. */}
                    {!output && (
                      <div className="flex items-center justify-between gap-3 border-t border-stone-200 px-5 py-3 sm:px-6">
                        <span className="text-[0.75rem] tabular-nums text-stone-400">0 words</span>
                        <button
                          type="button"
                          disabled
                          className="flex h-10 items-center gap-1.5 rounded-full border border-stone-200 px-5 text-[0.84375rem] font-semibold text-stone-400"
                        >
                          <Copy size={15} aria-hidden="true" /> Copy
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>

            <aside className="xl:sticky xl:top-6">
              <DetectionScore
                score={detectionScore}
                result={detection}
                error={scanError}
                isScanning={isScanning}
                onScan={handleScan}
                target={outputText.trim() ? "humanized" : "input"}
                disabled={!scanTarget.trim()}
              />
            </aside>
          </div>
        ) : (
          <div className="mt-6">
            <GitDiffViewer
              originalText={output?.source ?? ""}
              humanizedText={outputText}
              onRestoreOriginal={(original) => {
                setInputText(original);
                setActiveTab("editor");
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
