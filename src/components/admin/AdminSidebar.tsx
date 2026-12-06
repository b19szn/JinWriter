"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  ShieldCheck,
  Activity,
  Users,
  Cpu,
  CreditCard,
  Key,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  BarChart3,
  Wallet,
  Mail,
  Globe,
  Webhook,
  Database,
  Shield,
  Paintbrush,
  Plug,
  Cloud,
  BrainCircuit,
  Languages,
  Headphones,
  ScrollText,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
}

interface Phase {
  number: number;
  shortName: string;
  title: string;
  badge: string;
  gradient: string;
  activeColor: string;
  glowColor: string;
  items: NavItem[];
}

const PHASES: Phase[] = [
  {
    number: 1,
    shortName: "Core",
    title: "Core Infrastructure",
    badge: "8 Modules",
    gradient: "from-violet-600 to-indigo-600",
    activeColor: "text-violet-300",
    glowColor: "shadow-violet-600/30 border-violet-500/40",
    items: [
      { id: "overview", label: "Overview", icon: Activity, href: "/admin" },
      { id: "users", label: "User Management", icon: Users, href: "/admin/users" },
      { id: "engine", label: "Engine Controls", icon: Cpu, href: "/admin/engine" },
      { id: "api", label: "API & Extensions", icon: Key, href: "/admin/api-keys" },
      { id: "financials", label: "Revenue & Plans", icon: CreditCard, href: "/admin/financials" },
      { id: "analytics", label: "Analytics", icon: BarChart3, href: "/admin/analytics" },
      { id: "logs", label: "Audit Logs", icon: FileText, href: "/admin/logs" },
      { id: "settings", label: "System Settings", icon: Settings, href: "/admin/settings" },
    ],
  },
  {
    number: 2,
    shortName: "Payments",
    title: "Business & Payments",
    badge: "6 Modules",
    gradient: "from-emerald-600 to-teal-600",
    activeColor: "text-emerald-300",
    glowColor: "shadow-emerald-600/30 border-emerald-500/40",
    items: [
      { id: "payment-gateway", label: "Payment Gateway", icon: Wallet, href: "/admin/payments" },
      { id: "subscriptions", label: "Subscription Manager", icon: CreditCard, href: "/admin/subscriptions" },
      { id: "webhooks", label: "Webhooks & Events", icon: Webhook, href: "/admin/webhooks" },
      { id: "email-templates", label: "Email Templates", icon: Mail, href: "/admin/emails" },
      { id: "domain-config", label: "Domain & SSL", icon: Globe, href: "/admin/domain" },
      { id: "database", label: "Database Manager", icon: Database, href: "/admin/database" },
    ],
  },
  {
    number: 3,
    shortName: "Advanced",
    title: "Advanced & Scale",
    badge: "8 Modules",
    gradient: "from-amber-500 to-rose-600",
    activeColor: "text-amber-300",
    glowColor: "shadow-amber-600/30 border-amber-500/40",
    items: [
      { id: "security", label: "Security Center", icon: Shield, href: "/admin/security" },
      { id: "branding", label: "Branding & Theme", icon: Paintbrush, href: "/admin/branding" },
      { id: "integrations", label: "Third-Party Tools", icon: Plug, href: "/admin/integrations" },
      { id: "cdn", label: "CDN & Deployments", icon: Cloud, href: "/admin/cdn" },
      { id: "ai-models", label: "AI Model Manager", icon: BrainCircuit, href: "/admin/ai-models" },
      { id: "localization", label: "Localization", icon: Languages, href: "/admin/localization" },
      { id: "support-tickets", label: "Support Tickets", icon: Headphones, href: "/admin/support" },
      { id: "changelog", label: "Changelog Manager", icon: ScrollText, href: "/admin/changelog" },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  // Determine active phase based on current pathname
  const getActivePhase = (): number => {
    for (const phase of PHASES) {
      for (const item of phase.items) {
        if (item.id === "overview" ? pathname === "/admin" : pathname.startsWith(item.href)) {
          return phase.number;
        }
      }
    }
    return 1;
  };

  const [activePhase, setActivePhase] = useState(getActivePhase());
  const [animating, setAnimating] = useState(false);

  // Auto switch tab if route changes to another phase
  useEffect(() => {
    const routePhase = getActivePhase();
    if (routePhase !== activePhase) {
      setActivePhase(routePhase);
    }
  }, [pathname]);

  const handlePhaseChange = (phaseNum: number) => {
    if (phaseNum === activePhase) return;
    setAnimating(true);
    setActivePhase(phaseNum);
    setTimeout(() => setAnimating(false), 250);
  };

  const currentPhase = PHASES.find((p) => p.number === activePhase)!;

  const isActive = (href: string, id: string) => {
    if (id === "overview") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`relative flex flex-col border-r border-[#1a1a24] bg-[#0b0b10] transition-all duration-300 ease-in-out z-20 font-sans ${
        collapsed ? "w-[74px]" : "w-[270px]"
      }`}
    >
      {/* Collapse Toggle Button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3.5 top-12 z-30 flex h-7 w-7 items-center justify-center rounded-full border border-[#2a2a38] bg-[#14141c] text-zinc-400 hover:text-white hover:bg-[#1f1f2c] shadow-xl hover:scale-105 transition-all"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
      </button>

      {/* Brand Header */}
      <a
        href="/admin"
        onClick={(e) => {
          e.preventDefault();
          window.location.href = "/admin";
        }}
        className="flex items-center gap-3 px-4 pt-5 pb-4 cursor-pointer hover:opacity-90 transition-opacity border-b border-[#161620]"
        title="Refresh Admin Command Center"
      >
        <div className="flex-shrink-0 flex items-center justify-center h-10 w-10 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-purple-500 shadow-lg shadow-violet-600/30 border border-violet-400/25">
          <ShieldCheck size={21} className="text-white" />
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-[16.5px] font-bold tracking-tight text-white leading-tight">
              JinWriter
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[9.5px] font-black text-violet-400 tracking-wider uppercase">
                ADMIN CONSOLE
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>
        )}
      </a>

      {/* Phase Segmented Control */}
      {!collapsed ? (
        <div className="px-3.5 pt-4 pb-2 space-y-3">
          {/* 3-Pill Segmented Switcher */}
          <div className="p-1 rounded-xl bg-[#111117] border border-[#1e1e28] flex items-center gap-1 shadow-inner">
            {PHASES.map((phase) => {
              const selected = activePhase === phase.number;
              return (
                <button
                  key={phase.number}
                  onClick={() => handlePhaseChange(phase.number)}
                  className={`flex-1 flex items-center justify-center py-2.5 rounded-lg text-[12.5px] font-bold transition-all duration-250 ${
                    selected
                      ? `bg-gradient-to-r ${phase.gradient} text-white shadow-lg ${phase.glowColor} scale-[1.02]`
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-[#181822]"
                  }`}
                >
                  <span className="truncate">{phase.shortName}</span>
                </button>
              );
            })}
          </div>

          {/* Clean Section Heading */}
          <div className="px-1 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`h-2 w-2 rounded-full bg-gradient-to-tr ${currentPhase.gradient}`}
              />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
                {currentPhase.title}
              </span>
            </div>
            <span className="text-[9.5px] font-black text-violet-300 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full">
              {currentPhase.badge}
            </span>
          </div>
        </div>
      ) : (
        /* Collapsed Phase Selector */
        <div className="flex flex-col items-center gap-2 pt-4 pb-2 px-2">
          {PHASES.map((phase) => {
            const selected = activePhase === phase.number;
            return (
              <button
                key={phase.number}
                onClick={() => handlePhaseChange(phase.number)}
                className={`flex items-center justify-center w-10 h-10 rounded-xl text-[12.5px] font-black transition-all ${
                  selected
                    ? `bg-gradient-to-tr ${phase.gradient} text-white shadow-lg ${phase.glowColor} ring-2 ring-violet-500/40`
                    : "bg-[#121218] text-zinc-500 hover:text-zinc-200 border border-[#1e1e28]"
                }`}
                title={`Phase ${phase.number}: ${phase.title}`}
              >
                {phase.number}
              </button>
            );
          })}
        </div>
      )}

      {/* Navigation Items (Smooth Fade Transition) */}
      <nav className="flex-1 flex flex-col gap-1 px-3 overflow-y-auto pt-2 pb-2 custom-scrollbar">
        <div
          className={`space-y-1 transition-all duration-300 ${
            animating ? "opacity-30 translate-y-1" : "opacity-100 translate-y-0"
          }`}
        >
          {currentPhase.items.map((item) => {
            const active = isActive(item.href, item.id);
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-violet-600/20 via-violet-600/10 to-transparent text-white font-semibold border-l-2 border-violet-500 shadow-[0_0_15px_rgba(124,58,237,0.12)]"
                    : "text-zinc-400 hover:text-white hover:bg-[#151520] hover:translate-x-0.5"
                } ${collapsed ? "justify-center px-0" : ""}`}
                title={collapsed ? item.label : undefined}
              >
                <item.icon
                  size={16}
                  strokeWidth={2}
                  className={`flex-shrink-0 transition-transform group-hover:scale-110 ${
                    active
                      ? "text-violet-400"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                />
                {!collapsed && (
                  <>
                    <span className="truncate flex-1">{item.label}</span>
                    {active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.8)] flex-shrink-0 animate-pulse" />
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Cluster Status Widget */}
      {!collapsed && (
        <div className="mx-3.5 mb-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3.5 backdrop-blur-md shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11.5px] font-bold text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              <span>Jin Cluster v5.2</span>
            </div>
            <span className="text-[9.5px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              ONLINE
            </span>
          </div>
          <div className="flex items-center justify-between mt-2 text-[10.5px] text-zinc-400 font-mono">
            <span>CPU 28%</span>
            <span>•</span>
            <span>GPU 45%</span>
            <span>•</span>
            <span>42ms</span>
          </div>
        </div>
      )}

      {/* Footer Exit Button */}
      <div className="border-t border-[#161620] p-3">
        <Link
          href="/dashboard"
          className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-zinc-400 hover:text-white hover:bg-violet-600/10 hover:border-violet-500/20 border border-transparent transition-all ${
            collapsed ? "justify-center px-0" : ""
          }`}
          title={collapsed ? "Exit to User Dashboard" : undefined}
        >
          <LogOut
            size={16}
            strokeWidth={2}
            className="flex-shrink-0 text-zinc-500 group-hover:text-violet-400 group-hover:-translate-x-0.5 transition-all"
          />
          {!collapsed && <span className="truncate">Exit to Dashboard</span>}
        </Link>
      </div>
    </aside>
  );
}
