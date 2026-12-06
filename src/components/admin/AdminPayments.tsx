"use client";

import { useState } from "react";
import { Wallet, CheckCircle2, CreditCard, Plus, ArrowRight } from "lucide-react";

export default function AdminPayments() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeGateway, setActiveGateway] = useState("stripe");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in max-w-5xl">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 shadow-2xl text-[13px] font-semibold">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Payment Gateway</h1>
        <p className="text-[13px] text-zinc-400 mt-1">
          Configure payment processors, manage keys, and enable billing methods.
        </p>
      </div>

      {/* Gateway Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { id: "stripe", name: "Stripe", desc: "Cards, wallets, local methods", status: "Connected", statusColor: "text-emerald-400", borderColor: "border-emerald-500/30" },
          { id: "paypal", name: "PayPal", desc: "PayPal balance, cards, Venmo", status: "Not Connected", statusColor: "text-zinc-500", borderColor: "border-[#1e1e28]" },
          { id: "lemonsqueezy", name: "LemonSqueezy", desc: "MoR, global taxes, licensing", status: "Not Connected", statusColor: "text-zinc-500", borderColor: "border-[#1e1e28]" },
        ].map((gw) => (
          <button
            key={gw.id}
            onClick={() => { setActiveGateway(gw.id); triggerToast(`Selected ${gw.name}`); }}
            className={`text-left rounded-2xl border ${activeGateway === gw.id ? "border-violet-500/40 bg-violet-600/[0.07]" : `${gw.borderColor} bg-[#111116]`} p-5 space-y-2 hover:border-violet-500/30 transition-all`}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-white">{gw.name}</h4>
              <span className={`text-[10.5px] font-bold ${gw.statusColor}`}>{gw.status}</span>
            </div>
            <p className="text-[12px] text-zinc-400">{gw.desc}</p>
          </button>
        ))}
      </div>

      {/* Stripe Config */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#1a1a24] pb-4">
          <Wallet size={17} className="text-violet-400" />
          <h3 className="text-[15px] font-bold text-white">Stripe Configuration</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Publishable Key</label>
            <input
              type="text"
              defaultValue="pk_live_51N..."
              className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white font-mono focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Secret Key</label>
            <input
              type="password"
              defaultValue="sk_live_51N..."
              className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white font-mono focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Webhook Secret</label>
            <input
              type="password"
              defaultValue="whsec_..."
              className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white font-mono focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Currency</label>
            <select className="w-full rounded-xl border border-[#272730] bg-[#181820] p-2.5 text-[13px] text-white font-semibold focus:outline-none cursor-pointer">
              <option value="usd">USD — US Dollar</option>
              <option value="eur">EUR — Euro</option>
              <option value="gbp">GBP — British Pound</option>
              <option value="bdt">BDT — Bangladeshi Taka</option>
            </select>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="space-y-3 pt-3 border-t border-[#1a1a24]">
          <h4 className="text-[13px] font-bold text-zinc-300 uppercase tracking-wider">Enabled Payment Methods</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { name: "Credit Card", enabled: true },
              { name: "Apple Pay", enabled: true },
              { name: "Google Pay", enabled: true },
              { name: "Bank Transfer", enabled: false },
              { name: "Crypto (USDT)", enabled: false },
              { name: "bKash/Nagad", enabled: false },
              { name: "Alipay", enabled: false },
              { name: "iDEAL", enabled: false },
            ].map((method) => (
              <div key={method.name} className="flex items-center gap-2 p-3 rounded-xl border border-[#1a1a24] bg-[#0c0c10]">
                <div className={`h-3 w-3 rounded-full ${method.enabled ? "bg-emerald-400" : "bg-[#272730]"}`} />
                <span className={`text-[12px] font-medium ${method.enabled ? "text-white" : "text-zinc-500"}`}>{method.name}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => triggerToast("Payment Gateway Settings Saved!")}
          className="w-full rounded-xl bg-violet-600 py-3 text-[13.5px] font-bold text-white hover:bg-violet-500 transition-all shadow-lg shadow-violet-600/25"
        >
          Save Payment Settings
        </button>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-4">
        <h3 className="text-[15px] font-bold text-white">Recent Transactions</h3>
        <div className="divide-y divide-[#1a1a24]">
          {[
            { user: "Dr. Aris Thorne", plan: "Pro → Agency", amount: "$79.00", date: "Today, 11:42 AM", status: "Success" },
            { user: "Elena Rostova", plan: "Free → Plus", amount: "$35.00", date: "Today, 10:15 AM", status: "Success" },
            { user: "Marcus Vance", plan: "Starter Renewal", amount: "$15.00", date: "Yesterday", status: "Success" },
            { user: "Sarah Jenkins", plan: "Free → Starter", amount: "$15.00", date: "Yesterday", status: "Refunded" },
          ].map((tx, idx) => (
            <div key={idx} className="flex items-center justify-between py-3">
              <div>
                <p className="text-[13px] font-semibold text-white">{tx.user}</p>
                <p className="text-[11.5px] text-zinc-400">{tx.plan} · {tx.date}</p>
              </div>
              <div className="text-right">
                <p className="text-[13px] font-bold text-white">{tx.amount}</p>
                <p className={`text-[10.5px] font-bold ${tx.status === "Success" ? "text-emerald-400" : "text-amber-400"}`}>{tx.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
