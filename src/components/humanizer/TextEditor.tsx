"use client";

import { Copy, Trash2, Check, Sparkles, Upload, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { ACCEPTED_FILES, readDocument } from "@/lib/detector/client";

interface TextEditorProps {
  text: string;
  onTextChange: (text: string) => void;
  onHumanize?: () => void;
  isHumanizing?: boolean;
  onError?: (message: string) => void;
}

export default function TextEditor({ text, onTextChange, onHumanize, isHumanizing, onError }: TextEditorProps) {
  const [copied, setCopied] = useState(false);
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
  const charCount = text.length;

  const handleCopy = () => {
    if (text) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClear = () => {
    onTextChange("");
  };

  const applyPreset = (presetText: string) => {
    onTextChange(presetText);
  };

  const samplePresets = [
    {
      label: "Academic Sample",
      text: "The integration of artificial intelligence into higher education offers unprecedented opportunities for personalized learning. Recent studies indicate that adaptive learning algorithms substantially increase student engagement while improving knowledge retention across technical disciplines.",
    },
    {
      label: "Business Pitch",
      text: "Our enterprise platform streamlines workflow automation by leveraging next-generation machine learning. By reducing operational friction, teams accelerate time-to-market and maximize overall efficiency.",
    },
  ];

  return (
    <div className="flex flex-1 flex-col rounded-lg border border-stone-200 bg-white overflow-hidden shadow-[0_1px_0_var(--color-stone-200),0_20px_40px_-28px_rgba(28,25,23,0.25)]">
      {/* Hero Header */}
      <div className="flex flex-col border-b border-stone-200 px-6 py-5 bg-stone-50/50">
        <h2 className="text-[1rem] font-semibold text-stone-900 flex items-center gap-2">
          <Sparkles size={16} className="text-ink-600" />
          Humanize your AI-generated text
        </h2>
        
        {/* Preset Toolbar */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[0.75rem] font-medium text-stone-500 mr-1">Quick start:</span>
          {samplePresets.map((preset) => (
            <button
              key={preset.label}
              onClick={() => applyPreset(preset.text)}
              className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[0.71875rem] font-medium text-stone-600 hover:text-stone-900 hover:border-stone-300 hover:shadow-sm transition-all"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Editor text input area */}
      <div className="flex-1 relative bg-white">
        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Paste your text here, or start writing..."
          className="w-full h-full min-h-[380px] resize-none bg-transparent px-8 py-7 font-heading text-[1.0625rem] leading-[1.75] text-stone-900 placeholder:text-stone-400 placeholder:italic focus:outline-none"
          spellCheck={false}
        />
        
        <div className="absolute bottom-4 right-6 text-[0.71875rem] font-medium text-stone-400">
          {wordCount.toLocaleString("en-US")} words
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between border-t border-stone-200 px-6 py-4 bg-stone-50/80 sticky bottom-0 z-10 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <input ref={fileRef} type="file" accept={ACCEPTED_FILES} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Upload a .docx, .txt or .md file"
            className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-2 text-[0.75rem] font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors shadow-sm"
          >
            <Upload size={14} />
            <span className="hidden sm:inline">Upload</span>
          </button>
          {text && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-[0.75rem] font-medium text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              title="Clear text"
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {text && (
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-2 text-[0.75rem] font-medium text-stone-700 hover:text-stone-900 hover:bg-stone-100 transition-colors shadow-sm"
              title="Copy text"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-emerald-500" />
                  <span className="text-emerald-500">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>
          )}
          
          <button
            onClick={onHumanize}
            disabled={!text.trim() || isHumanizing}
            className="flex items-center gap-2 rounded-full bg-ink-700 hover:bg-ink-800 px-6 py-2.5 text-[0.875rem] font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isHumanizing ? (
              <>
                <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                <span>Humanizing…</span>
              </>
            ) : (
              <>
                <Wand2 size={16} />
                <span>Humanize Text</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
