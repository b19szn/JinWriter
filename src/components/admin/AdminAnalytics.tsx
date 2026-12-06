"use client";

import { BarChart3, TrendingUp, Users, Globe, Clock } from "lucide-react";

export default function AdminAnalytics() {
  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Analytics</h1>
        <p className="text-[13px] text-zinc-400 mt-1">
          Platform usage statistics, traffic patterns, and growth insights.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Daily Active Users", value: "3,420", change: "+12%", icon: Users, color: "text-violet-400" },
          { label: "Avg Session Duration", value: "8m 42s", change: "+5.2%", icon: Clock, color: "text-cyan-400" },
          { label: "Page Views (7d)", value: "142k", change: "+28.3%", icon: Globe, color: "text-emerald-400" },
          { label: "Conversion Rate", value: "6.8%", change: "+1.2%", icon: TrendingUp, color: "text-amber-400" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-5 space-y-3">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">{stat.label}</span>
              <stat.icon size={17} className={stat.color} />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-white">{stat.value}</span>
              <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-0.5">
                <TrendingUp size={12} />
                {stat.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Usage Breakdown */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
        <h3 className="text-[15px] font-bold text-white flex items-center gap-2">
          <BarChart3 size={16} className="text-violet-400" />
          Feature Usage Breakdown (Last 30 Days)
        </h3>

        <div className="space-y-4">
          {[
            { name: "Humanizer", usage: 68, calls: "245,800", color: "bg-violet-500" },
            { name: "AI Writer", usage: 22, calls: "79,400", color: "bg-cyan-500" },
            { name: "AI Detector", usage: 10, calls: "36,100", color: "bg-amber-500" },
          ].map((feature) => (
            <div key={feature.name} className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-white">{feature.name}</span>
                <span className="text-zinc-400 text-[12px]">
                  {feature.calls} calls · <span className="font-bold text-white">{feature.usage}%</span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#1a1a24] overflow-hidden">
                <div
                  className={`h-full rounded-full ${feature.color} transition-all duration-500`}
                  style={{ width: `${feature.usage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Countries */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-4">
        <h3 className="text-[15px] font-bold text-white">Top Countries by Traffic</h3>
        <div className="space-y-3">
          {[
            { country: "United States", users: "4,280", pct: 34 },
            { country: "United Kingdom", users: "1,870", pct: 15 },
            { country: "Bangladesh", users: "1,560", pct: 12 },
            { country: "India", users: "1,240", pct: 10 },
            { country: "Germany", users: "980", pct: 8 },
          ].map((c) => (
            <div key={c.country} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-medium text-white">{c.country}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[12px] text-zinc-400">{c.users} users</span>
                <span className="text-[12px] font-bold text-violet-300 w-10 text-right">{c.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
