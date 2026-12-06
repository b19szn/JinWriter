"use client";

import { useState } from "react";
import { Sliders, CheckCircle2 } from "lucide-react";

export default function AdminEngine() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [config, setConfig] = useState({
    defaultModel: "jin-pro",
    defaultLevel: 8,
    citationSafeguard: true,
    turboModeGlobal: true,
    antiWatermarkPurge: true,
    maxInputWords: 10000,
  });

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const Toggle = ({
    label,
    desc,
    value,
    onChange,
  }: {
    label: string;
    desc: string;
    value: boolean;
    onChange: () => void;
  }) => (
    <div className="flex items-center justify-between p-4 rounded-xl border border-[#1a1a24] bg-[#0c0c10] hover:border-[#272730] transition-colors">
      <div className="pr-4">
        <p className="text-[13px] font-bold text-white">{label}</p>
        <p className="text-[11.5px] text-zinc-400 mt-0.5">{desc}</p>
      </div>
      <button
        onClick={onChange}
        className={`h-6 w-11 rounded-full p-0.5 transition-colors flex-shrink-0 ${
          value ? "bg-violet-600" : "bg-[#272730]"
        }`}
      >
        <div
          className={`h-5 w-5 rounded-full bg-white transition-transform shadow-sm ${
            value ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in max-w-4xl">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 shadow-2xl text-[13px] font-semibold">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Engine Controls</h1>
        <p className="text-[13px] text-zinc-400 mt-1">
          Adjust default model, strength levels, and safeguard rules across all users globally.
        </p>
      </div>

      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-[#1a1a24] pb-4">
          <Sliders size={17} className="text-violet-400" />
          <h3 className="text-[15px] font-bold text-white">Global Jin Engine v5.2 Parameters</h3>
        </div>

        {/* Model & Strength */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[12.5px] font-semibold text-zinc-300">Default Model Engine</label>
            <select
              value={config.defaultModel}
              onChange={(e) => setConfig({ ...config, defaultModel: e.target.value })}
              className="w-full rounded-xl border border-[#272730] bg-[#181820] p-3 text-[13px] font-semibold text-white focus:border-violet-500 focus:outline-none cursor-pointer"
            >
              <option value="jin-pro">Jin 5.2 Pro Engine (Recommended)</option>
              <option value="jin-mini">Jin 5.2 Mini Engine (Fast)</option>
              <option value="legacy">Legacy 4.0 Engine</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[12.5px] font-semibold text-zinc-300">
              Default Humanization Level: <span className="text-violet-400 font-bold">{config.defaultLevel}</span>
            </label>
            <input
              type="range"
              min={1}
              max={10}
              value={config.defaultLevel}
              onChange={(e) => setConfig({ ...config, defaultLevel: parseInt(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10.5px] text-zinc-500">
              <span>1 — Light</span>
              <span>5 — Balanced</span>
              <span>10 — Maximum</span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[12.5px] font-semibold text-zinc-300">Max Input Words per Request</label>
          <input
            type="number"
            value={config.maxInputWords}
            onChange={(e) => setConfig({ ...config, maxInputWords: parseInt(e.target.value) || 0 })}
            className="w-full max-w-xs rounded-xl border border-[#272730] bg-[#181820] p-3 text-[13px] font-semibold text-white focus:border-violet-500 focus:outline-none"
          />
        </div>

        {/* Safeguard Toggles */}
        <div className="space-y-3 pt-4 border-t border-[#1a1a24]">
          <h4 className="text-[13px] font-bold text-zinc-300 uppercase tracking-wider">Safeguards & Features</h4>

          <Toggle
            label="Smart Citation Protection (APA/MLA)"
            desc="Preserves academic citations and bracket references intact during rewrites"
            value={config.citationSafeguard}
            onChange={() => setConfig({ ...config, citationSafeguard: !config.citationSafeguard })}
          />
          <Toggle
            label="Sub-1s Jin Turbo Pipeline Acceleration"
            desc="Enable high-throughput GPU inference pool for Pro & Agency subscribers"
            value={config.turboModeGlobal}
            onChange={() => setConfig({ ...config, turboModeGlobal: !config.turboModeGlobal })}
          />
          <Toggle
            label="Forensic Anti-Watermark Purge"
            desc="Automatically strip Claude/GPT forensic watermark tokens before processing"
            value={config.antiWatermarkPurge}
            onChange={() => setConfig({ ...config, antiWatermarkPurge: !config.antiWatermarkPurge })}
          />
        </div>

        <button
          onClick={() => triggerToast("Jin Engine Configuration Saved Globally!")}
          className="w-full rounded-xl bg-violet-600 py-3 text-[13.5px] font-bold text-white hover:bg-violet-500 transition-all shadow-lg shadow-violet-600/25"
        >
          Save Engine Configurations
        </button>
      </div>
    </div>
  );
}
