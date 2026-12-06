"use client";

import { CreditCard, TrendingUp, Users } from "lucide-react";

export default function AdminFinancials() {
  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Revenue & Plans</h1>
        <p className="text-[13px] text-zinc-400 mt-1">
          Subscription plan tiers, pricing configuration, and revenue breakdown.
        </p>
      </div>

      {/* Revenue Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Monthly Revenue", value: "$42,850", change: "+24.1%", icon: CreditCard, color: "text-emerald-400" },
          { label: "Annual Revenue", value: "$514,200", change: "+31.8%", icon: TrendingUp, color: "text-violet-400" },
          { label: "Paid Subscribers", value: "842", change: "+18.4%", icon: Users, color: "text-cyan-400" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-5 space-y-3">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">{item.label}</span>
              <item.icon size={17} className={item.color} />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-white">{item.value}</span>
              <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-0.5">
                <TrendingUp size={12} />
                {item.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Plan Tiers */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
        <h3 className="text-[15px] font-bold text-white">Subscription Plan Configuration</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { name: "Free", monthly: "$0", annual: "$0", words: "1,000 words", subscribers: "8,240", color: "border-zinc-700" },
            { name: "Starter", monthly: "$15/mo", annual: "$9/mo", words: "25k words", subscribers: "2,890", color: "border-blue-500/30" },
            { name: "Pro Writer", monthly: "$29/mo", annual: "$17/mo", words: "150k words", subscribers: "980", color: "border-violet-500/30" },
            { name: "Agency", monthly: "$79/mo", annual: "$45/mo", words: "Unlimited", subscribers: "370", color: "border-amber-500/30" },
          ].map((plan) => (
            <div key={plan.name} className={`rounded-xl border ${plan.color} bg-[#0c0c10] p-5 space-y-3`}>
              <h4 className="font-bold text-white text-[16px]">{plan.name}</h4>
              <div className="text-[12px] text-zinc-300 space-y-1.5">
                <p>Monthly: <span className="font-bold text-white">{plan.monthly}</span></p>
                <p>Annual: <span className="font-bold text-emerald-400">{plan.annual}</span></p>
                <p>Quota: <span className="font-bold text-violet-300">{plan.words}</span></p>
              </div>
              <div className="pt-2 border-t border-[#1a1a24]">
                <p className="text-[11px] text-zinc-400">
                  <span className="font-bold text-white">{plan.subscribers}</span> active subscribers
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
