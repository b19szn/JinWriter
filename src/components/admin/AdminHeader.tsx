"use client";

import { Bell, Search, Globe } from "lucide-react";

export default function AdminHeader() {
  return (
    <header className="flex items-center justify-between border-b border-[#1a1a22] bg-[#0e0e14]/80 backdrop-blur-xl px-6 py-3 z-10">
      {/* Left: Search */}
      <div className="relative w-72">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search users, logs, settings..."
          className="w-full rounded-lg border border-[#222230] bg-[#141419] pl-9 pr-4 py-2 text-[12.5px] text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none transition-colors"
        />
      </div>

      {/* Right: Status & Actions */}
      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.07] px-3 py-1.5 text-[11px] font-bold text-emerald-400">
          <Globe size={12} />
          <span>All Systems Operational</span>
        </div>

        <button className="relative flex items-center justify-center w-9 h-9 rounded-lg border border-[#222230] bg-[#141419] text-zinc-400 hover:text-white hover:border-[#333340] transition-all">
          <Bell size={15} />
          <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-indigo-600 text-[9px] font-bold text-white flex items-center justify-center shadow-lg">
            3
          </span>
        </button>

        <div className="flex items-center gap-2.5 rounded-lg border border-[#222230] bg-[#141419] px-3 py-1.5 cursor-pointer hover:border-[#333340] transition-all">
          <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-[11px] font-bold text-white shadow-md">
            S
          </div>
          <div className="hidden sm:block">
            <p className="text-[12px] font-semibold text-white leading-tight">Shezan</p>
            <p className="text-[10px] text-indigo-400 font-bold">Superadmin</p>
          </div>
        </div>
      </div>
    </header>
  );
}
