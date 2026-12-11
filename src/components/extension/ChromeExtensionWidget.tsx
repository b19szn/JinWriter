"use client";

import { useState } from "react";
import { Puzzle, CheckCircle2, Download, Zap, X, Globe, Copy } from "lucide-react";

interface ChromeExtensionWidgetProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ChromeExtensionWidget({ isOpen, onClose }: ChromeExtensionWidgetProps) {
  const [installed, setInstalled] = useState(false);

  if (!isOpen) return null;

  const handleInstall = () => {
    setInstalled(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in">
      <div className="relative w-full max-w-xl rounded-lg border border-ink-500/30 bg-[#0d0f14] p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1e1e24] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-ink-500/20 border border-ink-500/30 text-ink-400">
              <Puzzle size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>JinWriter Chrome & Edge Extension</span>
                <span className="rounded-full bg-ink-500/20 border border-ink-500/30 px-2 py-0.5 text-[0.625rem] font-bold text-ink-300">
                  v2.4 Extension
                </span>
              </h3>
              <p className="text-[0.78125rem] text-stone-400">
                Humanize AI text inside Google Docs, Gmail, Notion, Canvas, & WordPress.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272a] text-stone-400 hover:text-white hover:bg-[#1c1c22]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Extension Interactive Feature Highlight */}
        <div className="rounded-md border border-ink-500/20 bg-gradient-to-b from-[#10141d] to-[#090b10] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[0.78125rem] font-bold text-white flex items-center gap-2">
              <Globe size={15} className="text-ink-400" />
              <span>1-Click Highlight & Humanize Anywhere</span>
            </span>
            <span className="text-[0.6875rem] text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 size={12} /> Chrome Web Store Approved
            </span>
          </div>

          {/* Extension Popup Simulation */}
          <div className="rounded-md border border-[#232936] bg-[#141924] p-3.5 space-y-2.5 shadow-md">
            <div className="flex items-center justify-between border-b border-[#222733] pb-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[0.71875rem] font-bold text-white">JinWriter Extension Active</span>
              </div>
              <span className="text-[0.625rem] text-stone-400 font-mono">Shortcut: Alt + H</span>
            </div>

            <p className="text-[0.75rem] text-stone-300 italic bg-[#0c0f16] p-2 rounded border border-[#1e2330]">
              "Select any sentence on Google Docs, press <strong>Alt + H</strong>, and JinWriter replaces it with 100% authentic human copy."
            </p>
          </div>

          {/* Features Supported */}
          <div className="grid grid-cols-2 gap-2 text-[0.75rem] text-stone-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={13} className="text-ink-400" />
              <span>Google Docs & Drive</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={13} className="text-ink-400" />
              <span>Gmail & Outlook</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={13} className="text-ink-400" />
              <span>Notion & ChatGPT</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={13} className="text-ink-400" />
              <span>Canvas LMS & Blackboard</span>
            </div>
          </div>
        </div>

        {/* Action button */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-[0.75rem] text-stone-500">Includes 1-Click Sync with your JinWriter Account</span>

          <button
            onClick={handleInstall}
            className="btn-hover inline-flex items-center gap-2 rounded-md bg-ink-600 px-6 py-2.5 text-[0.8125rem] font-semibold text-white hover:bg-ink-500 transition-all shadow-lg shadow-ink-600/25"
          >
            <Download size={15} />
            <span>{installed ? "Extension Added to Browser! ✓" : "Add to Chrome (Free)"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
