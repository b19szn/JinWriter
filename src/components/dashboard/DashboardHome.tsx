"use client";

import Link from "next/link";
import { ArrowRight, Copy, Check, PenLine, ScanSearch, Sparkles } from "lucide-react";
import { useState } from "react";
import { useCurrentUser } from "@/components/auth/UserProvider";

// Each tool gets its own accent so the cards stand out as the main entry points.
// Class strings are written out in full so Tailwind can detect them.
const TOOLS = [
  {
    title: "Humanizer",
    desc: "Rewrite AI text so it reads naturally human.",
    href: "/dashboard/humanizer",
    icon: PenLine,
    card: "border-violet-200 bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 hover:border-violet-400 hover:shadow-violet-200/60",
    tile: "bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-violet-300/50",
    cta: "bg-violet-600 group-hover:bg-violet-700",
  },
  {
    title: "AI Detector",
    desc: "Check text against Turnitin, GPTZero and more.",
    href: "/dashboard/ai-detector",
    icon: ScanSearch,
    card: "border-teal-200 bg-gradient-to-br from-teal-50 via-white to-sky-50 hover:border-teal-400 hover:shadow-teal-200/60",
    tile: "bg-gradient-to-br from-teal-500 to-sky-500 shadow-teal-300/50",
    cta: "bg-teal-600 group-hover:bg-teal-700",
  },
  {
    title: "AI Writer",
    desc: "Draft essays, posts and emails from a prompt.",
    href: "/dashboard/ai-writer",
    icon: Sparkles,
    card: "border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 hover:border-amber-400 hover:shadow-amber-200/60",
    tile: "bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-300/50",
    cta: "bg-amber-600 group-hover:bg-amber-700",
  },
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
  const user = useCurrentUser();
  const firstName = user?.name.split(" ")[0] ?? "";
  const plan = user?.plan;
  const pct = (used: number, limit: number) => (limit > 0 ? Math.min(100, (used / limit) * 100) : 100);
  const STATS: { label: string; value: string; sub: string; progress?: number }[] = plan
    ? [
        {
          label: "Humanizations today",
          value: plan.usedHumanize.toLocaleString("en-US"),
          sub: `of ${plan.humanizePerDay.toLocaleString("en-US")}`,
          progress: pct(plan.usedHumanize, plan.humanizePerDay),
        },
        {
          label: "AI scans today",
          value: plan.usedScans.toLocaleString("en-US"),
          sub: `of ${plan.scansPerDay.toLocaleString("en-US")}`,
          progress: pct(plan.usedScans, plan.scansPerDay),
        },
        {
          label: "Your plan",
          value: plan.name,
          sub: `Up to ${plan.wordsPerInput.toLocaleString("en-US")} words per input`,
        },
      ]
    : [];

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
              Welcome back{firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-2 text-[15px] text-stone-500">What would you like to work on today?</p>
          </div>
          <Link
            href="/dashboard/billing"
            className="text-[13.5px] font-medium text-ink-700 hover:text-ink-800 underline-offset-4 hover:underline"
          >
            {user?.plan?.paid ? "Plan & billing" : "Upgrade plan"}
          </Link>
        </section>

        {/* Stats */}
        {STATS.length > 0 && (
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
        )}

        {/* Tools */}
        <section>
          <h2 className="text-[20px] font-medium text-stone-900">Tools</h2>
          <p className="mt-1 text-[13.5px] text-stone-500">Pick a tool to start working.</p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {TOOLS.map((t) => {
              const Icon = t.icon;
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  className={`group flex flex-col rounded-xl border p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${t.card}`}
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-lg text-white shadow-md ${t.tile}`}
                  >
                    <Icon size={20} strokeWidth={2.2} />
                  </span>
                  <span className="mt-4 text-[16px] font-semibold text-stone-900">{t.title}</span>
                  <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-stone-600">{t.desc}</p>
                  <span
                    className={`mt-5 inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-colors ${t.cta}`}
                  >
                    Open {t.title}
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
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

    </div>
  );
}
