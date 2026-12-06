"use client";

import { useState } from "react";
import { X, Check, ShieldCheck, Zap, Lock, CreditCard } from "lucide-react";

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PricingModal({ isOpen, onClose }: PricingModalProps) {
  const [annualBilling, setAnnualBilling] = useState(true);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  if (!isOpen) return null;

  const plans = [
    {
      id: "starter",
      name: "Starter",
      description: "For students & solo content creators",
      priceMonthly: "$20",
      priceAnnual: "$12",
      period: "/month",
      words: "50,000 Words / Month",
      features: [
        "100% Turnitin & GPTZero Bypass",
        "Deep Scan Heatmap Inspector",
        "APA/MLA Citation Safeguard",
        "Fast 3-Second Humanizer",
        "Email Support",
      ],
      highlight: false,
    },
    {
      id: "pro",
      name: "Pro Writer",
      description: "For power writers & academic researchers",
      priceMonthly: "$49",
      priceAnnual: "$29",
      period: "/month",
      words: "200,000 Words / Month",
      features: [
        "Everything in Starter",
        "Personal Voice DNA Style Cloning",
        "Unlimited Turnitin PDF Audits",
        "Sub-1 Second Turbo Processing",
        "Priority 24/7 Support",
        "Chrome Extension Access",
      ],
      highlight: true,
      badge: "MOST POPULAR",
    },
    {
      id: "agency",
      name: "Agency & Enterprise",
      description: "For teams, publishers & high-volume output",
      priceMonthly: "$129",
      priceAnnual: "$79",
      period: "/month",
      words: "1,000,000 Words / Month",
      features: [
        "Everything in Pro Writer",
        "Multi-User Team Workspaces (5 Seats)",
        "Dedicated API Key Access",
        "Custom Voice Profile Creation",
        "Dedicated Account Manager",
        "SLA & Priority Uptime",
      ],
      highlight: false,
    },
  ];

  const handleCheckout = (planId: string) => {
    setSelectedPlan(planId);
    setIsProcessingCheckout(true);
    setTimeout(() => {
      setIsProcessingCheckout(false);
      setCheckoutSuccess(true);
      setTimeout(() => {
        setCheckoutSuccess(false);
        onClose();
      }, 2000);
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-700/60 backdrop-blur-sm p-4 animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-xl border border-stone-200 bg-white p-6 lg:p-8 shadow-2xl space-y-6">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-md border border-stone-200 text-stone-500 hover:text-stone-900 hover:bg-stone-100"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="text-center space-y-3 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-ink-50 px-3.5 py-1 text-[11.5px] font-bold text-ink-700">
            <Zap size={13} className="text-ink-600 animate-pulse" />
            <span>UNLOCK FULL JINWRITER POWER</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Humanize Unlimited AI Text & Pass Turnitin 100%
          </h2>

          <p className="text-[13.5px] text-stone-600 font-medium">
            Choose the plan that fits your writing volume. All plans include 30-day money-back guarantee.
          </p>

          {/* Billing Switcher (Save 40%) */}
          <div className="inline-flex items-center gap-3 rounded-full border border-stone-200 bg-stone-100 p-1 mt-2">
            <button
              onClick={() => setAnnualBilling(false)}
              className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition-all ${
                !annualBilling ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setAnnualBilling(true)}
              className={`rounded-full px-4 py-1.5 text-[12px] font-semibold flex items-center gap-1.5 transition-all ${
                annualBilling
                  ? "bg-ink-600 text-white shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <span>Annual Billing</span>
              <span className="rounded-full bg-emerald-500 text-white px-2 py-0.5 text-[10px] font-bold">
                SAVE 40%
              </span>
            </button>
          </div>
        </div>

        {/* Plan Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-lg p-6 flex flex-col justify-between transition-all duration-300 ${
                plan.highlight
                  ? "border-2 border-ink-600 bg-gradient-to-b from-ink-50/60 via-white to-white shadow-xl ring-2 ring-ink-600/20"
                  : "border border-stone-200 bg-stone-50/50 hover:bg-white hover:border-stone-300 shadow-xs"
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-ink-600 px-3 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase shadow-sm">
                  {plan.badge}
                </div>
              )}

              <div>
                <h3 className="text-lg font-bold text-stone-900">{plan.name}</h3>
                <p className="text-[12px] text-stone-600 mt-1 min-h-[36px] font-medium">{plan.description}</p>

                <div className="mt-4 mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-stone-900">
                      {annualBilling ? plan.priceAnnual : plan.priceMonthly}
                    </span>
                    <span className="text-[12px] text-stone-500 font-medium">{plan.period}</span>
                  </div>
                  {annualBilling && (
                    <span className="text-[10.5px] text-emerald-700 font-semibold block mt-1">
                      Billed annually ({plan.priceAnnual} × 12)
                    </span>
                  )}
                  <div className="mt-2 text-[12px] font-bold text-ink-700 bg-ink-50 border border-ink-200 rounded-md px-2.5 py-1.5 text-center">
                    {plan.words}
                  </div>
                </div>

                {/* Features list */}
                <div className="space-y-2.5 text-[12.5px] text-stone-700 border-t border-stone-200 pt-4 font-medium">
                  {plan.features.map((feat, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check size={15} className="text-emerald-600 flex-shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upgrade Action Button */}
              <button
                onClick={() => handleCheckout(plan.id)}
                disabled={isProcessingCheckout && selectedPlan === plan.id}
                className={`mt-6 w-full rounded-md py-3 text-[13px] font-bold transition-all ${
                  plan.highlight
                    ? "bg-ink-600 text-white hover:bg-ink-700"
                    : "bg-ink-700 text-white hover:bg-ink-800 shadow-xs"
                }`}
              >
                {isProcessingCheckout && selectedPlan === plan.id ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Connecting Payment Gateway...
                  </span>
                ) : checkoutSuccess && selectedPlan === plan.id ? (
                  "Upgrade Complete! 🎉"
                ) : (
                  `Upgrade to ${plan.name}`
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Money Back Guarantee Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-[12.5px]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-100 text-emerald-700">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="font-bold text-emerald-950">100% Risk-Free 30-Day Money Back Guarantee</p>
              <p className="text-emerald-800 text-[11.5px] font-medium">
                If JinWriter fails to pass your AI detector checks, request a 100% full refund within 30 days. No questions asked.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-emerald-800 font-medium text-[11px] flex-shrink-0">
            <span className="flex items-center gap-1">
              <Lock size={12} /> 256-Bit SSL Encrypted
            </span>
            <span className="flex items-center gap-1">
              <CreditCard size={12} /> Stripe & PayPal
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
