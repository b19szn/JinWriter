"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "What is JinWriter?",
    a: "JinWriter is an AI text humanizer and detector. It takes AI-generated content from tools like ChatGPT, Claude, or Gemini and rewrites it so it reads as naturally human-written.",
  },
  {
    q: "Who is JinWriter for?",
    a: "Anyone who uses AI to write — students, bloggers, marketers, copywriters, researchers, and professionals. If you need your AI-assisted content to read naturally and sound authentically human, JinWriter is built for you.",
  },
  {
    q: "Does it actually work? Will my text be humanized?",
    a: "Yes. JinWriter is specifically designed to produce human-quality writing that reads naturally. You can verify results instantly using the built-in AI detector before and after humanizing — no guesswork required.",
  },
  {
    q: "Will my humanized text be flagged as plagiarism?",
    a: "No. JinWriter generates original rewrites — it doesn't copy from existing sources. The output is unique to your input, so it won't trigger plagiarism detectors.",
  },
  {
    q: "Is my text stored or shared with anyone?",
    a: "No. Text you submit for humanization or scanning is not stored after processing is complete. We don't save your content, share it with third parties, or use it for training. Your writing stays yours.",
  },
  {
    q: "What if AI detectors get updated — will JinWriter still work?",
    a: "Yes. JinWriter is continuously updated to ensure your humanized content stays natural and high-quality as writing standards evolve.",
  },
  {
    q: "How is JinWriter different from other AI humanizers?",
    a: "Most humanizers produce awkward, error-filled text. JinWriter delivers clean, natural output in under 10 seconds, with a built-in detector to verify results, sentence-level fine-tuning, and multiple rewrite levels.",
  },
  {
    q: "Is there a free plan?",
    a: "Yes. The free plan includes limited daily usage and standard input length. No credit card required — just sign up and start using it immediately.",
  },
  {
    q: "What plans are available?",
    a: "Free ($0) — 10 humanizations/day with 1,000 words per input. Starter ($20/mo) — 50/day with 5,000 words. Plus ($50/mo) — 150/day. Pro ($100/mo) — 350/day. All paid plans include the V2 detector, Deep Scan, and priority processing.",
  },
];

export default function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section className="relative py-24 lg:py-32 bg-paper" id="faq">
      <div className="mx-auto max-w-3xl px-6 lg:px-10">
        {/* Header */}
        <div className="text-center mb-12 space-y-2">
          <h2 className="text-[32px] sm:text-[40px] font-medium text-stone-900 leading-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-[14.5px] text-stone-600 font-medium">
            Everything you need to know about JinWriter.
          </p>
        </div>

        {/* Accordion */}
        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-stone-200/80 bg-white overflow-hidden transition-all shadow-xs"
            >
              <button
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="flex w-full items-center justify-between px-6 py-4.5 text-left hover:bg-stone-50/50 transition-colors"
              >
                <span className="text-[14.5px] font-bold text-stone-900 pr-4">{faq.q}</span>
                <ChevronDown
                  size={18}
                  className={`text-stone-500 flex-shrink-0 transition-transform duration-200 ${
                    openIdx === idx ? "rotate-180 text-stone-900" : ""
                  }`}
                />
              </button>
              <div
                className={`overflow-hidden transition-all duration-300 ${
                  openIdx === idx ? "max-h-[500px] pb-5" : "max-h-0"
                }`}
              >
                <p className="px-6 text-[13.5px] leading-relaxed text-stone-600 font-normal border-t border-stone-100 pt-3">{faq.a}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
