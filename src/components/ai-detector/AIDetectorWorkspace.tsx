"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Eye,
  FileText,
  Loader2,
  PencilLine,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  Download,
  Zap,
} from "lucide-react";
import ScoreMeter from "@/components/brand/ScoreMeter";
import { ACCEPTED_FILES, readDocument, scanText } from "@/lib/detector/client";
import { MIN_WORDS, VERDICT_LABELS, wordsOf, type DetectionResult } from "@/lib/detector/shared";

const aiTone = (ai: number) =>
  ai >= 62
    ? { text: "text-rose-700", chip: "bg-rose-50 text-rose-700 border-rose-200" }
    : ai >= 38
      ? { text: "text-amber-700", chip: "bg-amber-50 text-amber-700 border-amber-200" }
      : { text: "text-emerald-700", chip: "bg-emerald-50 text-emerald-700 border-emerald-200" };

const sentenceClass = (ai: number) =>
  ai >= 70
    ? "bg-rose-100/90 decoration-rose-400"
    : ai >= 45
      ? "bg-amber-100/80 decoration-amber-400"
      : "bg-transparent";

const SUMMARY: Record<DetectionResult["verdict"], string> = {
  ai: "This text shows strong, consistent markers of AI generation.",
  mostly_ai: "Most of this text reads as AI-generated, possibly with light human edits.",
  mixed: "This text mixes AI-like and human-like passages.",
  mostly_human: "This text reads mostly human, with a few AI-like passages.",
  human: "This text reads as human-written.",
};

export default function AIDetectorWorkspace() {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [scannedText, setScannedText] = useState("");
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [view, setView] = useState<"edit" | "highlight">("edit");
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<{ message: string; upgrade?: boolean } | null>(null);
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const wordCount = useMemo(() => wordsOf(text).length, [text]);
  const tooShort = wordCount > 0 && wordCount < MIN_WORDS;

  const handleScan = async () => {
    if (!text.trim() || isScanning) return;
    setError(null);
    setIsScanning(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const r = await scanText(text, ctrl.signal);
    abortRef.current = null;
    setIsScanning(false);
    if (!r.ok) {
      setError({ message: r.error, upgrade: r.upgrade });
      return;
    }
    setResult(r.result);
    setScannedText(text.replace(/\r\n?/g, "\n"));
    setView("highlight");
    startTransition(() => router.refresh()); // update the usage counter in the header
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const content = await readDocument(file);
      if (!content.trim()) throw new Error("No text found in that file.");
      setText(content);
      setFileName(file.name);
      setResult(null);
      setView("edit");
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : "That file couldn't be read." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const stale = result !== null && text.replace(/\r\n?/g, "\n") !== scannedText;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      {/* Header */}
      <div className="border-b border-stone-200/80 px-5 py-5 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[1.5rem] sm:text-[1.75rem] font-medium text-stone-900 leading-tight">AI Detector</h1>
            <p className="mt-1 text-[0.84375rem] text-stone-500">
              A trained deep-learning classifier, backed by stylometry and a neural forensic judge, scores your text and highlights every AI-like sentence.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[0.71875rem] text-stone-500">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/70 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-rose-400" /> Likely AI
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/70 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Possibly AI
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/70 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-stone-300" /> Human
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 p-5 lg:min-h-[600px] lg:flex-row lg:gap-6 lg:p-8 lg:overflow-hidden">
        {/* Text input / highlighted view */}
        <div className="flex flex-1 flex-col gap-4 min-w-0 lg:overflow-hidden">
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

          <div className="flex flex-1 flex-col rounded-xl border border-stone-200 bg-white/90 backdrop-blur-xl overflow-hidden shadow-sm min-h-[300px]">
            {result && (
              <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-stone-50 px-4 py-2">
                <div className="inline-flex rounded-full border border-stone-200 bg-white p-0.5">
                  {([
                    ["highlight", "Highlights", Eye],
                    ["edit", "Edit text", PencilLine],
                  ] as const).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setView(id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.75rem] transition-colors ${
                        view === id ? "bg-ink-700 text-white font-medium" : "text-stone-500 hover:text-stone-900"
                      }`}
                    >
                      <Icon size={13} />
                      {label}
                    </button>
                  ))}
                </div>
                {stale && <span className="text-[0.71875rem] text-amber-700">Text changed since the last scan</span>}
              </div>
            )}

            {result && view === "highlight" ? (
              <HighlightedText text={scannedText} result={result} />
            ) : (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the text you want to check for AI writing…"
                className="flex-1 w-full min-h-[260px] lg:min-h-[340px] resize-none bg-transparent p-5 text-[0.90625rem] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:outline-none selection:bg-emerald-500/30"
                spellCheck={false}
              />
            )}

            <div className="flex items-center justify-between gap-3 border-t border-stone-200 px-5 py-3 bg-stone-50">
              <span className="min-w-0 truncate text-[0.75rem] text-stone-500">
                <span className="text-stone-900 font-extrabold">{wordCount.toLocaleString("en-US")}</span> words
                {tooShort && <span className="text-amber-700"> · at least {MIN_WORDS} needed</span>}
                {fileName && (
                  <span className="ml-2 inline-flex items-center gap-1 text-stone-400">
                    <FileText size={12} /> {fileName}
                  </span>
                )}
              </span>
              <input ref={fileRef} type="file" accept={ACCEPTED_FILES} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="btn-hover flex shrink-0 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-[0.71875rem] font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-all shadow-sm"
              >
                <Upload size={13} />
                <span className="hidden sm:inline">Upload document (.docx, .txt, .md)</span>
                <span className="sm:hidden">Upload</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <button
                onClick={handleScan}
                disabled={!text.trim() || tooShort || isScanning}
                className="flex w-full sm:w-auto justify-center items-center gap-2.5 rounded-full bg-ink-700 hover:bg-ink-800 px-7 py-3 text-[0.875rem] font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isScanning ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    <ScanSearch size={17} />
                    {result ? "Scan again" : "Scan for AI"}
                  </>
                )}
              </button>
              {isScanning && (
                <button type="button" onClick={() => abortRef.current?.abort()} className="rounded-full px-4 text-[0.8125rem] text-stone-500 hover:text-stone-900">
                  Cancel
                </button>
              )}
            </div>

            {result && result.ai >= 38 && (
              <Link
                href="/dashboard/humanizer"
                className="btn-hover flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-ink-600 to-ink-600 px-5 py-3 text-[0.84375rem] font-bold text-white shadow-lg shadow-ink-600/25 transition-all"
              >
                <Zap size={15} />
                <span>Humanize this text →</span>
              </Link>
            )}
          </div>
        </div>

        {/* Report */}
        <div className="flex flex-col rounded-lg border border-stone-200 bg-white w-full lg:w-[380px] flex-shrink-0 overflow-hidden">
          <div className="border-b border-stone-200 px-5 py-3.5 bg-stone-50">
            <h3 className="text-[0.8125rem] font-semibold text-stone-900 flex items-center gap-2 font-heading">
              <ShieldCheck size={16} className="text-emerald-500" />
              <span>Detection report</span>
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {isScanning ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 animate-fade-in text-center">
                <div className="relative">
                  <div className="h-20 w-20 rounded-full border-2 border-stone-100" />
                  <div className="absolute inset-0 h-20 w-20 rounded-full border-2 border-transparent border-t-emerald-500 animate-spin" />
                </div>
                <p className="text-[0.8125rem] font-semibold text-stone-600">Analyzing writing patterns…</p>
                <p className="max-w-[240px] text-[0.71875rem] text-stone-500">
                  Measuring burstiness, vocabulary and phrasing, and running the neural judge on every sentence.
                </p>
              </div>
            ) : result ? (
              <Report result={result} text={scannedText} />
            ) : (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-stone-50 border border-stone-200">
                  <ShieldCheck size={28} className="text-emerald-500" />
                </div>
                <div>
                  <p className="text-[0.84375rem] font-bold text-stone-900">No scan yet</p>
                  <p className="text-[0.75rem] text-stone-500 mt-1 max-w-[240px]">
                    Paste at least {MIN_WORDS} words (150+ gives the most reliable result) and click &apos;Scan for AI&apos;.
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

function HighlightedText({ text, result }: { text: string; result: DetectionResult }) {
  const parts: React.ReactNode[] = [];
  let pos = 0;
  result.sentences.forEach((s, i) => {
    if (s.start > pos) parts.push(text.slice(pos, s.start));
    parts.push(
      <span
        key={i}
        title={`${s.ai}% AI probability`}
        className={`rounded-sm px-0.5 -mx-0.5 transition-colors box-decoration-clone ${sentenceClass(s.ai)}`}
      >
        {text.slice(s.start, s.end)}
      </span>
    );
    pos = s.end;
  });
  if (pos < text.length) parts.push(text.slice(pos));
  return (
    <div className="flex-1 min-h-[260px] lg:min-h-[340px] overflow-y-auto whitespace-pre-wrap break-words p-5 text-[0.90625rem] leading-[1.85] text-stone-900">
      {parts}
    </div>
  );
}

function DownloadReportButton({ result, text }: { result: DetectionResult; text: string }) {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const download = async () => {
    setState("busy");
    try {
      // Loaded on demand so the PDF library never slows down the page.
      const { downloadReport } = await import("@/lib/detector/report-pdf");
      downloadReport(result, text);
      setState("idle");
    } catch (err) {
      console.error("[detector] Report failed", err);
      setState("error");
    }
  };
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={download}
        disabled={state === "busy"}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-[0.75rem] font-medium text-stone-700 hover:border-ink-400 hover:text-ink-700 transition-colors disabled:opacity-60"
      >
        {state === "busy" ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
        Download full report (PDF)
      </button>
      {state === "error" && <span className="text-[0.6875rem] text-rose-700">Couldn&apos;t create the PDF. Please try again.</span>}
    </div>
  );
}

function Report({ result, text }: { result: DetectionResult; text: string }) {
  const tone = aiTone(result.ai);
  const flagged = result.sentences.filter((s) => s.ai >= 50).length;
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Score */}
      <div>
        <div className="flex items-baseline justify-center gap-2">
          <span className={`text-[3rem] leading-none font-semibold font-heading tabular-nums ${tone.text}`}>{result.ai}%</span>
          <span className="text-[0.6875rem] text-stone-500 font-medium uppercase tracking-wider">AI probability</span>
        </div>
        <div className="mt-4">
          <ScoreMeter value={result.ai} mode="ai" />
        </div>
        <div className="mt-4 text-center">
          <span className={`inline-block rounded-full px-3 py-1 text-[0.71875rem] font-bold border ${tone.chip}`}>{VERDICT_LABELS[result.verdict]}</span>
          <p className="mt-2 text-[0.78125rem] text-stone-600">{SUMMARY[result.verdict]}</p>
        </div>
        <div className="mt-3">
          <DownloadReportButton result={result} text={text} />
        </div>
      </div>

      {/* Key numbers */}
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Human", `${result.human}%`],
          ["AI sentences", `${flagged}/${result.sentences.length}`],
          ["Confidence", result.confidence],
        ].map(([label, value]) => (
          <div key={label} className="rounded-md border border-stone-200 bg-stone-50/60 px-2 py-2.5">
            <dt className="text-[0.65625rem] uppercase tracking-wider text-stone-400">{label}</dt>
            <dd className="mt-0.5 text-[0.9375rem] font-semibold capitalize text-stone-900 tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {result.warnings.length > 0 && (
        <ul className="space-y-1.5">
          {result.warnings.map((w) => (
            <li key={w} className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[0.75rem] text-amber-900">
              <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-600" />
              {w}
            </li>
          ))}
        </ul>
      )}

      {/* Engines */}
      <section>
        <h4 className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-stone-400">Engine breakdown</h4>
        <ul className="space-y-2.5">
          {result.engines.map((e) => (
            <li key={e.id}>
              <div className="flex items-center justify-between text-[0.78125rem]">
                <span className="text-stone-700">{e.label}</span>
                {e.ai !== null ? (
                  <span className={`font-semibold tabular-nums ${aiTone(e.ai).text}`}>{e.ai}% AI</span>
                ) : (
                  <span className="text-[0.71875rem] text-stone-400">{e.note ?? "Off"}</span>
                )}
              </div>
              {e.ai !== null && (
                <div className="mt-1">
                  <ScoreMeter value={e.ai} mode="ai" size="sm" />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Judge reasons */}
      {result.reasons.length > 0 && (
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-[0.6875rem] font-medium uppercase tracking-wider text-stone-400">
            <Sparkles size={12} /> Forensic notes
          </h4>
          <ul className="space-y-1.5 text-[0.78125rem] text-stone-700">
            {result.reasons.map((r) => (
              <li key={r} className="flex gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-stone-400" />
                {r}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Signals */}
      {result.signals.length > 0 && (
        <section>
          <h4 className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-stone-400">What we found</h4>
          <ul className="space-y-2">
            {result.signals.slice(0, 10).map((s) => (
              <li key={s.id} className="rounded-md border border-stone-200 px-3 py-2">
                <div className="flex items-center justify-between gap-2 text-[0.78125rem]">
                  <span className="flex items-center gap-1.5 font-medium text-stone-800">
                    {s.direction === "ai" ? (
                      <ArrowUpRight size={13} className="text-rose-600" />
                    ) : (
                      <ArrowDownRight size={13} className="text-emerald-600" />
                    )}
                    {s.label}
                  </span>
                  <span className="shrink-0 text-[0.71875rem] tabular-nums text-stone-500">{s.value}</span>
                </div>
                <p className="mt-1 text-[0.71875rem] leading-snug text-stone-500">{s.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-[0.6875rem] leading-snug text-stone-400">
        No AI detector is 100% accurate. Use this score as evidence, not proof, especially for short or heavily edited text.
      </p>
    </div>
  );
}
