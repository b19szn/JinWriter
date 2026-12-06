"use client";

import { FileText } from "lucide-react";

const LOGS = [
  { time: "12:42:01", level: "SUCCESS", color: "text-emerald-400", msg: "Humanized 1,420 words for Shezan Mahmud (Turnitin bypass: 100%)." },
  { time: "12:41:45", level: "SUCCESS", color: "text-emerald-400", msg: "Generated Turnitin Audit PDF Certificate #JIN-88921." },
  { time: "12:40:12", level: "PURGE", color: "text-amber-400", msg: "Purged 14 Claude watermark tokens from input stream." },
  { time: "12:38:50", level: "AUTH", color: "text-emerald-400", msg: "Superadmin logged into JinWriter Admin Console." },
  { time: "12:35:22", level: "SUCCESS", color: "text-emerald-400", msg: "Humanized 3,200 words for Dr. Aris Thorne (Level 9, Pro Engine)." },
  { time: "12:33:10", level: "WARN", color: "text-amber-400", msg: "User Bot Spammer exceeded rate limit — account auto-suspended." },
  { time: "12:30:04", level: "SUCCESS", color: "text-emerald-400", msg: "AI Writer generated 2,800 words — Blog Post format for Elena Rostova." },
  { time: "12:28:55", level: "PURGE", color: "text-amber-400", msg: "Purged 8 GPT-4 watermark tokens from input stream." },
  { time: "12:25:00", level: "SYSTEM", color: "text-cyan-400", msg: "Jin Turbo Pipeline health check passed — latency 42ms, GPU 45%." },
  { time: "12:22:18", level: "AUTH", color: "text-emerald-400", msg: "New user signup: Sarah Jenkins (Free Plan)." },
  { time: "12:20:01", level: "SUCCESS", color: "text-emerald-400", msg: "AI Detector scan completed — 2,400 words, 98.2% AI probability." },
  { time: "12:15:30", level: "BILLING", color: "text-violet-400", msg: "Marcus Vance upgraded from Free to Starter plan ($15/mo)." },
];

export default function AdminLogs() {
  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in">
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Audit & Security Logs</h1>
          <p className="text-[13px] text-zinc-400 mt-1">
            Real-time forensic security audit trail for all platform operations.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.07] px-3 py-1.5 text-[11px] font-bold text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Live Streaming</span>
        </div>
      </div>

      {/* Logs */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] overflow-hidden">
        <div className="border-b border-[#1a1a24] px-5 py-3 flex items-center gap-2">
          <FileText size={14} className="text-violet-400" />
          <span className="text-[12.5px] font-bold text-white">Security Audit Trail</span>
        </div>

        <div className="divide-y divide-[#141420] font-mono text-[12px]">
          {LOGS.map((log, idx) => (
            <div key={idx} className="flex items-start gap-3 px-5 py-3 hover:bg-[#14141c] transition-colors">
              <span className="text-zinc-500 flex-shrink-0 w-[72px]">[{log.time}]</span>
              <span className={`font-bold flex-shrink-0 w-[70px] ${log.color}`}>[{log.level}]</span>
              <span className="text-zinc-300">{log.msg}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
