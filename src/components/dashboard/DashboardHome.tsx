"use client";

import Link from "next/link";
import { ArrowRight, Copy, Check } from "lucide-react";
import { useState } from "react";
import PricingModal from "../pricing/PricingModal";
import { USER_PROFILE } from "@/lib/constants";

const STATS = [
  { label: "Words humanized", value: "14,250", sub: "of 50,000", progress: 28.5 },
  { label: "Average human score", value: "99.4%", sub: "Turnitin & GPTZero" },
  { label: "Active streak", value: "7 days", sub: "Keep it going" },
];

const TOOLS = [
  { title: "Humanizer", desc: "Rewrite AI text so it reads naturally human.", href: "/dashboard/humanizer" },
  { title: "AI Detector", desc: "Check text against Turnitin, GPTZero and more.", href: "/dashboard/ai-detector" },
  { title: "AI Writer", desc: "Draft essays, posts and emails from a prompt.", href: "/dashboard/ai-writer" },
];

const RECENT = [
  {
    id: "doc-1",
    title: "Cognitive Benefits of Physical Exercise",
    score: "99.2% human",
    good: true,
    words: 420,
    time: "10 mins ago",
    snippet: "Consistent exercise significantly improves cognitive function over time by promoting neuroplasticity...",
  },
  {
    id: "doc-2",
    title: "AI Ethics and Machine Learning Essay",
    score: "98% AI",
    good: false,
    words: 850,
    time: "2 hours ago",
    snippet: "It is important to note that these findings have significant implications for the field of ethics...",
  },
  {
    id: "doc-3",
    title: "SaaS Product Launch Email Sequence",
    score: "99.8% human",
    good: true,
    words: 310,
    time: "Yesterday",
    snippet: "We are thrilled to announce our latest platform upgrade designed to streamline your daily workflow...",
  },
];

export default function DashboardHome() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const firstName = USER_PROFILE.name.split(" ")[0];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Content column: max 896px ≈ 62% of a 1440px screen (golden ratio) */}
      <div className="mx-auto max-w-4xl px-6 py-12 lg:py-16 space-y-14">
        {/* Greeting */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[32px] font-medium text-stone-900 leading-tight">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-[15px] text-stone-500">What would you like to work on today?</p>
          </div>
          <button
            onClick={() => setPricingModalOpen(true)}
            className="text-[13.5px] font-medium text-ink-700 hover:text-ink-800 underline-offset-4 hover:underline"
          >
            Upgrade plan
          </button>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200">
          {STATS.map((s) => (
            <div key={s.label} className="bg-white p-6">
              <p className="text-[12.5px] text-stone-500">{s.label}</p>
              <p className="mt-2 font-heading text-[28px] font-medium text-stone-900 tabular-nums leading-none">
                {s.value}
                {s.progress !== undefined && (
                  <span className="ml-1.5 font-sans text-[12.5px] text-stone-400">{s.sub}</span>
                )}
              </p>
              {s.progress !== undefined ? (
                <div className="mt-4 h-1 rounded-full bg-stone-100">
                  <div className="h-full rounded-full bg-ink-600" style={{ width: `${s.progress}%` }} />
                </div>
              ) : (
                <p className="mt-3 text-[12px] text-stone-400">{s.sub}</p>
              )}
            </div>
          ))}
        </section>

        {/* Tools */}
        <section>
          <h2 className="text-[20px] font-medium text-stone-900">Tools</h2>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {TOOLS.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="group rounded-lg border border-stone-200 bg-white p-6 hover:border-ink-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-medium text-stone-900">{t.title}</span>
                  <ArrowRight
                    size={16}
                    className="text-stone-300 group-hover:text-ink-700 group-hover:translate-x-0.5 transition"
                  />
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-stone-500">{t.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent documents */}
        <section>
          <h2 className="text-[20px] font-medium text-stone-900">Recent documents</h2>
          <ul className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
            {RECENT.map((doc) => (
              <li key={doc.id} className="flex items-center gap-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-stone-900 truncate">{doc.title}</p>
                  <p className="mt-0.5 text-[12.5px] text-stone-400">
                    {doc.words} words · {doc.time}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[12.5px] tabular-nums ${
                    doc.good ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {doc.score}
                </span>
                <button
                  onClick={() => handleCopy(doc.id, doc.snippet)}
                  className="shrink-0 rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-900 transition-colors"
                  title="Copy snippet"
                >
                  {copiedId === doc.id ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <PricingModal isOpen={pricingModalOpen} onClose={() => setPricingModalOpen(false)} />
    </div>
  );
}
