"use client";

import {
  PenLine,
  ScanSearch,
  Fingerprint,
  Zap,
  Search,
  RefreshCw,
} from "lucide-react";

const features = [
  {
    icon: PenLine,
    title: "AI Humanizer",
    description:
      "Rewrites AI text with natural human phrasing. Pick from ten rewrite levels, from a light polish to a full rewrite.",
  },
  {
    icon: ScanSearch,
    title: "AI Detector",
    description:
      "Scan your text before and after humanizing. See exactly which sentences are flagged.",
  },
  {
    icon: Fingerprint,
    title: "Human by Design",
    description:
      "Your text reads as fully human with a natural tone, rhythm, and flow.",
  },
  {
    icon: Zap,
    title: "Fast Processing",
    description:
      "Get your humanized text back in seconds, not minutes. Built for speed at scale.",
  },
  {
    icon: Search,
    title: "Deep Scan",
    description:
      "Sentence-by-sentence analysis with color-coded highlights showing exactly what's flagged.",
  },
  {
    icon: RefreshCw,
    title: "Alternative Rewrites",
    description:
      "Click any sentence to choose from multiple alternatives. Fine-tune the output to your voice.",
  },
];

export default function FeaturesSection() {
  return (
    <section className="relative py-24 lg:py-32 bg-paper" id="features">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header */}
        <div className="text-center mb-14 space-y-2">
          <h2 className="text-[2rem] sm:text-[2.5rem] font-medium text-stone-900 leading-tight">
            Everything You Need
          </h2>
          <p className="text-[1rem] text-stone-600 font-medium">
            Humanize. Detect. Improve.
          </p>
        </div>

        {/* Feature cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, idx) => (
            <div
              key={feature.title}
              className="group rounded-lg border border-stone-200/80 bg-white p-6 hover:border-stone-300 hover:shadow-md transition-all duration-300 shadow-xs"
              style={{ animationDelay: `${idx * 80}ms` }}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-stone-100 text-stone-900 group-hover:bg-ink-700 group-hover:text-white transition-all duration-300 mb-4 border border-stone-200">
                <feature.icon size={20} />
              </div>
              <h3 className="text-[1rem] font-bold text-stone-900 mb-2">{feature.title}</h3>
              <p className="text-[0.84375rem] leading-relaxed text-stone-600 font-normal">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
