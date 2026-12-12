"use client";

import { Trash2, Upload, Wand2 } from "lucide-react";
import { useRef } from "react";
import { ACCEPTED_FILES, readDocument } from "@/lib/detector/client";
import { HUMANIZE_MIN_WORDS } from "@/lib/humanizer/shared";

interface TextEditorProps {
  text: string;
  onTextChange: (text: string) => void;
  onHumanize?: () => void;
  isHumanizing?: boolean;
  onError?: (message: string) => void;
}

const SAMPLES = [
  {
    label: "Academic",
    text: "The integration of artificial intelligence into higher education offers unprecedented opportunities for personalized learning. Recent studies indicate that adaptive learning algorithms substantially increase student engagement while improving knowledge retention across technical disciplines. Furthermore, it is important to note that these tools play a pivotal role in fostering self-directed study habits among undergraduates.",
  },
  {
    label: "Business",
    text: "Our enterprise platform streamlines workflow automation by leveraging next-generation machine learning. By reducing operational friction, teams accelerate time-to-market and maximize overall efficiency. Moreover, our comprehensive analytics suite empowers decision-makers to unlock actionable insights across the entire organization.",
  },
];

/** The input half of the Humanizer card: the text box, samples, upload and the Humanize button. */
export default function TextEditor({ text, onTextChange, onHumanize, isHumanizing, onError }: TextEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const content = await readDocument(file);
      if (!content.trim()) throw new Error("No text found in that file.");
      onTextChange(content);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "That file couldn't be read.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="flex min-h-[26rem] flex-col">
      <div className="flex min-h-12 items-center justify-between gap-3 px-5 pt-3 sm:px-6">
        <h2 className="font-sans text-[0.8125rem] font-semibold tracking-normal text-stone-900">Your text</h2>
        {!text && (
          <div className="flex items-center gap-1.5 text-[0.75rem] text-stone-500">
            <span className="hidden sm:inline">Try a sample:</span>
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => onTextChange(s.text)}
                className="rounded-full border border-stone-200 bg-white px-2.5 py-1 font-medium text-stone-600 transition-colors hover:border-stone-300 hover:text-stone-900"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <textarea
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        onKeyDown={(e) => {
          // Ctrl+Enter (or Cmd+Enter) humanizes without reaching for the mouse.
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onHumanize?.();
          }
        }}
        placeholder="Paste your AI-generated text here…"
        aria-label="Text to humanize"
        className="min-h-[18rem] w-full flex-1 resize-none bg-transparent px-5 py-3 font-heading text-[1.0625rem] leading-[1.75] text-stone-900 placeholder:text-stone-400 focus:outline-none sm:px-6"
        spellCheck={false}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-5 py-3 sm:px-6">
        <div className="flex items-center gap-1">
          <input ref={fileRef} type="file" accept={ACCEPTED_FILES} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Upload a .docx, .txt or .md file"
            className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[0.78125rem] font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
          >
            <Upload size={14} aria-hidden="true" />
            Upload
          </button>
          {text && (
            <button
              type="button"
              onClick={() => onTextChange("")}
              className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[0.78125rem] font-medium text-stone-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 size={14} aria-hidden="true" />
              Clear
            </button>
          )}
          <span className="ml-2 text-[0.75rem] tabular-nums text-stone-400">
            {wordCount.toLocaleString("en-US")} words
            {wordCount > 0 && wordCount < HUMANIZE_MIN_WORDS && <span className="text-amber-700"> · {HUMANIZE_MIN_WORDS} minimum</span>}
          </span>
        </div>

        <button
          type="button"
          onClick={onHumanize}
          disabled={!text.trim() || isHumanizing}
          title="Humanize (Ctrl+Enter)"
          className="flex h-10 items-center gap-2 rounded-full bg-ink-700 px-5 text-[0.875rem] font-semibold text-white transition-colors hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isHumanizing ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
              Humanizing…
            </>
          ) : (
            <>
              <Wand2 size={16} aria-hidden="true" />
              Humanize
            </>
          )}
        </button>
      </div>
    </div>
  );
}
