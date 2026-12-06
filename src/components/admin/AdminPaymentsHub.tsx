"use client";

import { useState } from "react";
import { CreditCard, Wallet } from "lucide-react";
import AdminCardGateways from "@/components/admin/AdminCardGateways";
import AdminCryptoGateway from "@/components/admin/AdminCryptoGateway";

export default function AdminPaymentsHub() {
  const [activeGateway, setActiveGateway] = useState<"card" | "crypto">("card");

  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in">
      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Payment Gateway
          </h1>
          <p className="text-[13px] text-zinc-400 mt-1">
            Configure card processors and crypto wallets to accept payments from your users.
          </p>
        </div>

        {/* Gateway Type Switcher */}
        <div className="flex items-center p-1 rounded-xl bg-[#111117] border border-[#1e1e28]">
          <button
            onClick={() => setActiveGateway("card")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-[12.5px] font-bold transition-all ${
              activeGateway === "card"
                ? "bg-indigo-600 text-white shadow-lg"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-[#181822]"
            }`}
          >
            <CreditCard size={14} />
            Card & Online Payments
          </button>
          <button
            onClick={() => setActiveGateway("crypto")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-[12.5px] font-bold transition-all ${
              activeGateway === "crypto"
                ? "bg-emerald-600 text-white shadow-lg"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-[#181822]"
            }`}
          >
            <Wallet size={14} />
            Crypto Payments
          </button>
        </div>
      </div>

      {/* Active Panel */}
      {activeGateway === "card" ? <AdminCardGateways /> : <AdminCryptoGateway />}
    </div>
  );
}
