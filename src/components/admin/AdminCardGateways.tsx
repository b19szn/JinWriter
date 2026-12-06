"use client";

import { useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Globe,
  Key,
  Link2,
  Shield,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  Copy,
  Eye,
  EyeOff,
  Zap,
  Plus,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Users,
  Percent,
} from "lucide-react";

/* ── Gateway definitions ──────────────────────────────────────────── */
interface Gateway {
  id: string;
  name: string;
  description: string;
  logo: string;
  color: string;
  bgColor: string;
  website: string;
  features: string[];
}

const GATEWAYS: Gateway[] = [
  {
    id: "stripe",
    name: "Stripe",
    description: "Industry-leading payment processing for internet businesses. Cards, wallets, bank transfers & more.",
    logo: "S",
    color: "#635BFF",
    bgColor: "#635BFF15",
    website: "https://stripe.com",
    features: ["Credit/Debit Cards", "Apple Pay", "Google Pay", "SEPA", "ACH", "Klarna", "Afterpay", "Link"],
  },
  {
    id: "paddle",
    name: "Paddle",
    description: "All-in-one payment infrastructure for SaaS. Handles tax, compliance, and billing globally.",
    logo: "P",
    color: "#FFCE00",
    bgColor: "#FFCE0015",
    website: "https://paddle.com",
    features: ["Cards", "PayPal", "Apple Pay", "Google Pay", "Wire Transfer", "Tax Management", "SaaS Billing"],
  },
  {
    id: "paypal",
    name: "PayPal",
    description: "Globally trusted payment platform with buyer protection and one-click checkout.",
    logo: "PP",
    color: "#003087",
    bgColor: "#00308715",
    website: "https://paypal.com",
    features: ["PayPal Balance", "Credit/Debit Cards", "PayPal Credit", "Venmo", "Pay Later"],
  },
  {
    id: "razorpay",
    name: "Razorpay",
    description: "Full-stack payment solution popular in India/Asia. UPI, net banking, wallets, and cards.",
    logo: "R",
    color: "#3395FF",
    bgColor: "#3395FF15",
    website: "https://razorpay.com",
    features: ["UPI", "Net Banking", "Credit/Debit Cards", "Wallets", "EMI", "Pay Later"],
  },
  {
    id: "lemonsqueezy",
    name: "Lemon Squeezy",
    description: "Merchant of record for digital products. Tax, compliance, and global payments simplified.",
    logo: "🍋",
    color: "#FFC233",
    bgColor: "#FFC23315",
    website: "https://lemonsqueezy.com",
    features: ["Cards", "PayPal", "Tax Compliance", "License Keys", "Subscriptions", "Digital Delivery"],
  },
];

/* ── Types ────────────────────────────────────────────────────────── */
interface GatewayConfig {
  enabled: boolean;
  testMode: boolean;
  publishableKey: string;
  secretKey: string;
  webhookSecret: string;
  webhookUrl: string;
}

const DEFAULT_CONFIG: GatewayConfig = {
  enabled: false,
  testMode: true,
  publishableKey: "",
  secretKey: "",
  webhookSecret: "",
  webhookUrl: "https://jinwriter.com/api/webhooks/",
};

/* ── Main Component ───────────────────────────────────────────────── */
export default function AdminCardGateways() {
  const [selectedGateway, setSelectedGateway] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [configs, setConfigs] = useState<Record<string, GatewayConfig>>(() => {
    const initial: Record<string, GatewayConfig> = {};
    GATEWAYS.forEach((gw) => {
      initial[gw.id] = {
        ...DEFAULT_CONFIG,
        webhookUrl: `https://jinwriter.com/api/webhooks/${gw.id}`,
        // Stripe comes pre-configured as "active" for demo
        ...(gw.id === "stripe" ? { enabled: true, publishableKey: "pk_live_51N...redacted", secretKey: "sk_live_51N...redacted", webhookSecret: "whsec_...redacted" } : {}),
      };
    });
    return initial;
  });

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleSecret = (key: string) => {
    setShowSecrets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateConfig = (gwId: string, field: keyof GatewayConfig, value: string | boolean) => {
    setConfigs((prev) => ({ ...prev, [gwId]: { ...prev[gwId], [field]: value } }));
  };

  const activeGateways = GATEWAYS.filter((gw) => configs[gw.id]?.enabled);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 shadow-2xl text-[13px] font-semibold">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: "Active Gateways", value: String(activeGateways.length), icon: CreditCard, color: "text-violet-400" },
          { label: "Monthly Revenue", value: "$12,480", icon: DollarSign, color: "text-emerald-400" },
          { label: "Success Rate", value: "98.2%", icon: TrendingUp, color: "text-cyan-400" },
          { label: "Active Subscribers", value: "342", icon: Users, color: "text-amber-400" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-bold text-zinc-500 uppercase tracking-wider">{kpi.label}</p>
              <kpi.icon size={14} className={kpi.color} />
            </div>
            <p className={`text-2xl font-black mt-1 ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Gateway Cards Grid */}
      <div className="space-y-3">
        <h3 className="text-[14px] font-bold text-white flex items-center gap-2">
          <Globe size={15} className="text-violet-400" />
          Payment Processors
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {GATEWAYS.map((gw) => {
            const config = configs[gw.id];
            const isSelected = selectedGateway === gw.id;

            return (
              <button
                key={gw.id}
                onClick={() => setSelectedGateway(isSelected ? null : gw.id)}
                className={`text-left rounded-2xl border p-5 transition-all duration-200 group ${
                  isSelected
                    ? "border-violet-500/40 bg-violet-600/[0.06] shadow-lg shadow-violet-600/10 scale-[1.01]"
                    : "border-[#1e1e28] bg-[#111116] hover:border-[#2a2a38] hover:bg-[#14141c]"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-[16px] font-black border border-white/5"
                      style={{ backgroundColor: gw.bgColor, color: gw.color }}
                    >
                      {gw.logo}
                    </div>
                    <div>
                      <p className="text-[14px] font-bold text-white">{gw.name}</p>
                      <p className="text-[10.5px] text-zinc-500 font-medium">
                        {config.testMode ? "Test Mode" : "Live Mode"}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                      config.enabled
                        ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                        : "text-zinc-500 bg-zinc-500/10 border-zinc-500/20"
                    }`}
                  >
                    {config.enabled ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>

                <p className="text-[11.5px] text-zinc-400 leading-relaxed mb-3">{gw.description}</p>

                {/* Feature Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {gw.features.slice(0, 4).map((f) => (
                    <span key={f} className="text-[9.5px] font-bold text-zinc-400 bg-[#181822] border border-[#222230] px-2 py-0.5 rounded-md">
                      {f}
                    </span>
                  ))}
                  {gw.features.length > 4 && (
                    <span className="text-[9.5px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-md">
                      +{gw.features.length - 4} more
                    </span>
                  )}
                </div>

                {/* Configure CTA */}
                <div className={`mt-4 flex items-center gap-1.5 text-[11px] font-bold ${isSelected ? "text-violet-400" : "text-zinc-500 group-hover:text-zinc-300"} transition-colors`}>
                  <span>{isSelected ? "Close Configuration" : "Configure"}</span>
                  <ArrowRight size={11} className={`transition-transform ${isSelected ? "rotate-90" : "group-hover:translate-x-0.5"}`} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expanded Configuration Panel */}
      {selectedGateway && (() => {
        const gw = GATEWAYS.find((g) => g.id === selectedGateway)!;
        const config = configs[selectedGateway];

        return (
          <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] overflow-hidden animate-fade-in">
            {/* Config Header */}
            <div className="flex items-center justify-between p-5 border-b border-[#1a1a24]">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-[14px] font-black"
                  style={{ backgroundColor: gw.bgColor, color: gw.color }}
                >
                  {gw.logo}
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-white">{gw.name} Configuration</h3>
                  <a href={gw.website} target="_blank" rel="noopener" className="text-[11px] text-violet-400 hover:underline flex items-center gap-1">
                    {gw.website} <ExternalLink size={9} />
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* Test/Live Toggle */}
                <button
                  onClick={() => {
                    updateConfig(selectedGateway, "testMode", !config.testMode);
                    triggerToast(`${gw.name} switched to ${config.testMode ? "Live" : "Test"} mode`);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[11.5px] font-bold border transition-all ${
                    config.testMode
                      ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                      : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                  }`}
                >
                  {config.testMode ? "🧪 Test Mode" : "🟢 Live Mode"}
                </button>
                {/* Enable/Disable Toggle */}
                <button
                  onClick={() => {
                    updateConfig(selectedGateway, "enabled", !config.enabled);
                    triggerToast(`${gw.name} ${config.enabled ? "disabled" : "enabled"}`);
                  }}
                  className="flex items-center gap-1.5"
                >
                  {config.enabled ? (
                    <ToggleRight size={28} className="text-emerald-400" />
                  ) : (
                    <ToggleLeft size={28} className="text-zinc-500" />
                  )}
                </button>
              </div>
            </div>

            {/* Config Body */}
            <div className="p-5 space-y-5">
              {/* API Keys Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Publishable Key */}
                <div className="space-y-2">
                  <label className="text-[11.5px] font-bold text-zinc-300 flex items-center gap-1.5">
                    <Key size={11} className="text-violet-400" />
                    {gw.id === "paddle" ? "Client-Side Token" : gw.id === "paypal" ? "Client ID" : "Publishable Key"}
                  </label>
                  <div className="relative">
                    <input
                      type={showSecrets[`${gw.id}-pk`] ? "text" : "password"}
                      value={config.publishableKey}
                      onChange={(e) => updateConfig(selectedGateway, "publishableKey", e.target.value)}
                      placeholder={`${gw.id === "stripe" ? "pk_live_..." : gw.id === "paddle" ? "pdl_..." : gw.id === "paypal" ? "AX..." : gw.id === "razorpay" ? "rzp_live_..." : "ls_..."}`}
                      className="w-full rounded-xl border border-[#272730] bg-[#181820] px-4 py-3 pr-20 text-[13px] text-white font-mono placeholder-zinc-600 focus:border-violet-500 focus:outline-none"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button onClick={() => toggleSecret(`${gw.id}-pk`)} className="p-1.5 rounded-lg hover:bg-[#222230] text-zinc-500 hover:text-zinc-300 transition-colors">
                        {showSecrets[`${gw.id}-pk`] ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                      <button onClick={() => { navigator.clipboard.writeText(config.publishableKey); triggerToast("Key copied!"); }} className="p-1.5 rounded-lg hover:bg-[#222230] text-zinc-500 hover:text-zinc-300 transition-colors">
                        <Copy size={13} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Secret Key */}
                <div className="space-y-2">
                  <label className="text-[11.5px] font-bold text-zinc-300 flex items-center gap-1.5">
                    <Shield size={11} className="text-red-400" />
                    {gw.id === "paddle" ? "API Key" : gw.id === "paypal" ? "Client Secret" : "Secret Key"}
                  </label>
                  <div className="relative">
                    <input
                      type={showSecrets[`${gw.id}-sk`] ? "text" : "password"}
                      value={config.secretKey}
                      onChange={(e) => updateConfig(selectedGateway, "secretKey", e.target.value)}
                      placeholder={`${gw.id === "stripe" ? "sk_live_..." : gw.id === "paddle" ? "pdl_api_..." : gw.id === "paypal" ? "EJ..." : gw.id === "razorpay" ? "rzp_secret_..." : "ls_sk_..."}`}
                      className="w-full rounded-xl border border-[#272730] bg-[#181820] px-4 py-3 pr-20 text-[13px] text-white font-mono placeholder-zinc-600 focus:border-violet-500 focus:outline-none"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button onClick={() => toggleSecret(`${gw.id}-sk`)} className="p-1.5 rounded-lg hover:bg-[#222230] text-zinc-500 hover:text-zinc-300 transition-colors">
                        {showSecrets[`${gw.id}-sk`] ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                      <button onClick={() => { navigator.clipboard.writeText(config.secretKey); triggerToast("Secret copied!"); }} className="p-1.5 rounded-lg hover:bg-[#222230] text-zinc-500 hover:text-zinc-300 transition-colors">
                        <Copy size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Webhook Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[11.5px] font-bold text-zinc-300 flex items-center gap-1.5">
                    <Link2 size={11} className="text-cyan-400" />
                    Webhook Endpoint
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded-xl border border-[#272730] bg-[#0c0c10] px-4 py-3 text-[12px] font-mono text-zinc-300 select-all">
                      {config.webhookUrl}
                    </div>
                    <button
                      onClick={() => { navigator.clipboard.writeText(config.webhookUrl); triggerToast("Webhook URL copied!"); }}
                      className="p-3 rounded-xl border border-[#272730] bg-[#181820] text-zinc-400 hover:text-white transition-colors"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11.5px] font-bold text-zinc-300 flex items-center gap-1.5">
                    <Shield size={11} className="text-amber-400" />
                    Webhook Signing Secret
                  </label>
                  <div className="relative">
                    <input
                      type={showSecrets[`${gw.id}-wh`] ? "text" : "password"}
                      value={config.webhookSecret}
                      onChange={(e) => updateConfig(selectedGateway, "webhookSecret", e.target.value)}
                      placeholder="whsec_..."
                      className="w-full rounded-xl border border-[#272730] bg-[#181820] px-4 py-3 pr-20 text-[13px] text-white font-mono placeholder-zinc-600 focus:border-violet-500 focus:outline-none"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button onClick={() => toggleSecret(`${gw.id}-wh`)} className="p-1.5 rounded-lg hover:bg-[#222230] text-zinc-500 hover:text-zinc-300 transition-colors">
                        {showSecrets[`${gw.id}-wh`] ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Supported Methods */}
              <div className="space-y-2">
                <label className="text-[11.5px] font-bold text-zinc-300">Supported Payment Methods</label>
                <div className="flex flex-wrap gap-2">
                  {gw.features.map((f) => (
                    <span key={f} className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                      <CheckCircle2 size={10} />
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => triggerToast(`${gw.name} configuration saved successfully!`)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-[13px] font-bold text-white hover:from-violet-500 hover:to-indigo-500 transition-all shadow-lg shadow-violet-600/25"
                >
                  <CheckCircle2 size={14} />
                  Save Configuration
                </button>
                <button
                  onClick={() => triggerToast(`Testing ${gw.name} connection...`)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#272730] bg-[#181820] text-[13px] font-bold text-zinc-300 hover:text-white hover:border-[#383840] transition-all"
                >
                  <Zap size={14} />
                  Test Connection
                </button>
                <a
                  href={gw.website}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#272730] bg-[#181820] text-[13px] font-bold text-zinc-300 hover:text-white hover:border-[#383840] transition-all ml-auto"
                >
                  <ExternalLink size={14} />
                  {gw.name} Dashboard
                </a>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Recent Payments Across All Gateways */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[#1a1a24]">
          <h3 className="text-[14px] font-bold text-white flex items-center gap-2">
            <TrendingUp size={15} className="text-violet-400" />
            Recent Card Payments
          </h3>
          <span className="text-[11px] text-zinc-500 font-medium">Last 7 days</span>
        </div>
        <table className="w-full text-left text-[12.5px] border-collapse">
          <thead>
            <tr className="border-b border-[#1a1a24] bg-[#0d0d12] text-zinc-400 font-semibold text-[10.5px] uppercase tracking-wider">
              <th className="p-4">Gateway</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Plan</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Method</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1a1a24]">
            {[
              { gw: "Stripe", customer: "Dr. Aris Thorne", plan: "Pro Writer", amount: "$29.00", method: "Visa •••• 4242", status: "succeeded", time: "2 min ago" },
              { gw: "Stripe", customer: "Elena Rostova", plan: "Agency", amount: "$79.00", method: "Mastercard •••• 5555", status: "succeeded", time: "18 min ago" },
              { gw: "PayPal", customer: "Marcus Vance", plan: "Starter", amount: "$15.00", method: "PayPal Balance", status: "succeeded", time: "1 hour ago" },
              { gw: "Paddle", customer: "Sarah Jenkins", plan: "Pro Writer", amount: "$29.00", method: "Apple Pay", status: "succeeded", time: "2 hours ago" },
              { gw: "Stripe", customer: "Alex Rivera", plan: "Pro Writer", amount: "$29.00", method: "Google Pay", status: "refunded", time: "5 hours ago" },
              { gw: "Razorpay", customer: "Priya Sharma", plan: "Starter", amount: "$15.00", method: "UPI", status: "succeeded", time: "8 hours ago" },
            ].map((tx, i) => (
              <tr key={i} className="hover:bg-[#14141c] transition-colors">
                <td className="p-4">
                  <span className="font-bold text-white">{tx.gw}</span>
                </td>
                <td className="p-4 font-semibold text-white">{tx.customer}</td>
                <td className="p-4 text-zinc-400">{tx.plan}</td>
                <td className="p-4 font-bold text-white">{tx.amount}</td>
                <td className="p-4">
                  <span className="text-[11px] font-mono text-zinc-300 bg-[#181822] border border-[#222230] px-2 py-1 rounded-md">{tx.method}</span>
                </td>
                <td className="p-4">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold capitalize ${
                    tx.status === "succeeded"
                      ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                      : "text-amber-400 bg-amber-500/10 border-amber-500/20"
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${tx.status === "succeeded" ? "bg-emerald-400" : "bg-amber-400"}`} />
                    {tx.status}
                  </span>
                </td>
                <td className="p-4 text-right text-zinc-400">{tx.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
