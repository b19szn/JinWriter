"use client";

import {
  Users,
  CreditCard,
  Cpu,
  ShieldCheck,
  TrendingUp,
  Server,
  ArrowUpRight,
  Activity,
  Sparkles,
  Globe,
  Zap,
} from "lucide-react";

export default function AdminOverview() {
  return (
    <div className="p-6 lg:p-8 space-y-7 text-zinc-100 animate-fade-in">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">System Overview</h1>
        <p className="text-[13px] text-zinc-400 mt-1">
          Real-time platform health, revenue metrics, and infrastructure status.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Total Active Users",
            value: "12,480",
            change: "+18.4%",
            sub: "1,240 new signups this week",
            icon: Users,
            iconColor: "text-violet-400",
            changeColor: "text-emerald-400",
          },
          {
            label: "Monthly Revenue (MRR)",
            value: "$42,850",
            change: "+24.1%",
            sub: "842 paid subscriptions",
            icon: CreditCard,
            iconColor: "text-emerald-400",
            changeColor: "text-emerald-400",
          },
          {
            label: "Words Humanized Today",
            value: "2.4M",
            change: "Avg 0.6s/req",
            sub: "18,920 total execution calls",
            icon: Cpu,
            iconColor: "text-cyan-400",
            changeColor: "text-cyan-400",
          },
          {
            label: "Turnitin Pass Rate",
            value: "99.8%",
            change: "Target Achieved",
            sub: "0 refund requests in 30 days",
            icon: ShieldCheck,
            iconColor: "text-amber-400",
            changeColor: "text-emerald-400",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-5 space-y-3 hover:border-[#2a2a36] transition-colors"
          >
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">{kpi.label}</span>
              <kpi.icon size={17} className={kpi.iconColor} />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-black text-white">{kpi.value}</span>
              <span className={`text-[11px] font-bold ${kpi.changeColor} flex items-center gap-0.5`}>
                {kpi.changeColor === "text-emerald-400" && kpi.change.startsWith("+") && (
                  <TrendingUp size={12} />
                )}
                {kpi.change}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Infrastructure Health */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-white flex items-center gap-2">
            <Server size={16} className="text-violet-400" />
            Jin AI Infrastructure & Pipeline Health
          </h3>
          <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
            ALL HEALTHY
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              name: "Jin Engine v5.2 Primary Cluster",
              status: "HEALTHY",
              latency: "42ms",
              load: "CPU 28%",
              statusColor: "text-emerald-400",
              statusBg: "bg-emerald-500/10",
            },
            {
              name: "Jin Turbo Pipeline (Sub-1s)",
              status: "ONLINE",
              latency: "890ms/1k words",
              load: "GPU 45%",
              statusColor: "text-emerald-400",
              statusBg: "bg-emerald-500/10",
            },
            {
              name: "Forensic Watermark Purger",
              status: "ACTIVE",
              latency: "Purged 142k tokens",
              load: "Queue: 0",
              statusColor: "text-emerald-400",
              statusBg: "bg-emerald-500/10",
            },
          ].map((cluster) => (
            <div
              key={cluster.name}
              className="rounded-xl border border-[#1a1a24] bg-[#0c0c10] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-white">{cluster.name}</span>
                <span
                  className={`text-[10px] font-bold ${cluster.statusColor} ${cluster.statusBg} px-2 py-0.5 rounded`}
                >
                  {cluster.status}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>{cluster.latency}</span>
                <span>{cluster.load}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "Manage Users",
            description: "Add, suspend, or upgrade user accounts",
            icon: Users,
            href: "/admin/users",
            gradient: "from-violet-600 to-indigo-600",
          },
          {
            title: "Engine Controls",
            description: "Tune Jin AI parameters globally",
            icon: Cpu,
            href: "/admin/engine",
            gradient: "from-cyan-600 to-blue-600",
          },
          {
            title: "View Audit Logs",
            description: "Real-time security forensic trail",
            icon: Activity,
            href: "/admin/logs",
            gradient: "from-amber-600 to-orange-600",
          },
        ].map((action) => (
          <a
            key={action.title}
            href={action.href}
            className="group rounded-2xl border border-[#1e1e28] bg-[#111116] p-5 hover:border-violet-500/30 transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr ${action.gradient} shadow-lg`}
              >
                <action.icon size={18} className="text-white" />
              </div>
              <ArrowUpRight
                size={16}
                className="text-zinc-500 group-hover:text-violet-400 transition-colors"
              />
            </div>
            <h4 className="text-[14px] font-bold text-white">{action.title}</h4>
            <p className="text-[12px] text-zinc-400 mt-1">{action.description}</p>
          </a>
        ))}
      </div>
    </div>
  );
}
