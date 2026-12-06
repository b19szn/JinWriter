"use client";

import Link from "next/link";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    description: "Get started with limited daily usage",
    features: [
      "10 humanizations/day",
      "10 AI scans/day",
      "1,000 words per input",
      "V2 Detector",
      "Deep Scan",
    ],
    cta: "Get Started Free",
    highlighted: false,
  },
  {
    name: "Starter",
    price: "$20",
    period: "/mo",
    description: "For regular content creators",
    features: [
      "50 humanizations/day",
      "50 AI scans/day",
      "5,000 words per input",
      "V2 Detector",
      "Deep Scan",
      "Priority processing",
    ],
    cta: "Start Starter Plan",
    highlighted: false,
  },
  {
    name: "Plus",
    price: "$50",
    period: "/mo",
    description: "For professionals and teams",
    features: [
      "150 humanizations/day",
      "150 AI scans/day",
      "5,000 words per input",
      "V2 Detector",
      "Deep Scan",
      "Priority processing",
      "Alternative rewrites",
    ],
    cta: "Start Plus Plan",
    highlighted: true,
  },
  {
    name: "Pro",
    price: "$100",
    period: "/mo",
    description: "For high-volume users",
    features: [
      "350 humanizations/day",
      "350 AI scans/day",
      "5,000 words per input",
      "V2 Detector",
      "Deep Scan",
      "Priority processing",
      "Alternative rewrites",
      "API access",
    ],
    cta: "Start Pro Plan",
    highlighted: false,
  },
];

export default function PricingSection() {
  return (
    <section className="relative py-24 lg:py-32 bg-white border-y border-stone-200/80" id="pricing">
      <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header */}
        <div className="text-center mb-14 space-y-2">
          <h2 className="text-[32px] sm:text-[40px] font-medium text-stone-900 leading-tight">
            Simple, Transparent Pricing
          </h2>
          <p className="text-[16px] text-stone-600 font-medium">
            Start free with limited usage. Upgrade when you need more daily volume.
          </p>
        </div>

        {/* Pricing cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-lg border p-6 transition-all duration-300 ${
                plan.highlighted
                  ? "border-stone-900 bg-ink-700 text-white shadow-xl shadow-stone-900/10 ring-2 ring-stone-900"
                  : "border-stone-200/80 bg-stone-50/50 hover:bg-white hover:border-stone-300 shadow-xs text-stone-900"
              }`}
            >
              {/* Plan header */}
              <div className="mb-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className={`text-[17px] font-bold ${plan.highlighted ? "text-white" : "text-stone-900"}`}>{plan.name}</h3>
                  {plan.highlighted && (
                    <span className="rounded-full bg-white/20 border border-white/30 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider shadow-xs">
                      Popular
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-0.5">
                  <span className={`text-3xl sm:text-4xl font-extrabold ${plan.highlighted ? "text-white" : "text-stone-900"}`}>{plan.price}</span>
                  <span className={`text-[13px] font-medium ${plan.highlighted ? "text-stone-400" : "text-stone-500"}`}>{plan.period}</span>
                </div>
                <p className={`mt-2 text-[12.5px] font-medium ${plan.highlighted ? "text-stone-300" : "text-stone-600"}`}>{plan.description}</p>
              </div>

              {/* Features */}
              <ul className="flex-1 space-y-3 mb-6">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check size={15} className={`mt-0.5 flex-shrink-0 ${plan.highlighted ? "text-emerald-400" : "text-emerald-600"}`} />
                    <span className={`text-[13px] font-medium ${plan.highlighted ? "text-stone-200" : "text-stone-700"}`}>{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Link
                href="/sign-up"
                className={`w-full rounded-md py-3 text-center text-[13.5px] font-bold transition-all ${
                  plan.highlighted
                    ? "bg-white text-stone-900 hover:bg-stone-100 shadow-md"
                    : "border border-stone-200 bg-white text-stone-800 hover:bg-stone-100 hover:text-stone-900 shadow-xs"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* Full comparison link */}
        <div className="mt-10 text-center">
          <Link
            href="/sign-up"
            className="text-[13.5px] font-semibold text-stone-600 hover:text-stone-900 underline underline-offset-4 transition-colors"
          >
            View full plan comparison & features →
          </Link>
        </div>
      </div>
    </section>
  );
}
