"use client";

import { Construction } from "lucide-react";
import Link from "next/link";

export default function AdminComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex-1 flex items-center justify-center p-8 animate-fade-in">
      <div className="text-center max-w-md space-y-4">
        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-600/20 to-indigo-600/20 border border-violet-500/20 mx-auto">
          <Construction size={28} className="text-violet-400" />
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
        <p className="text-[14px] text-zinc-400 leading-relaxed">{description}</p>
        <div className="pt-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1e1e28] border border-[#2a2a36] px-5 py-2.5 text-[13px] font-semibold text-zinc-300 hover:text-white hover:border-violet-500/30 transition-all"
          >
            ← Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
