"use client";

import { useState } from "react";
import { Key, CheckCircle2, Plus, Copy } from "lucide-react";

export default function AdminApiKeys() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const [keys, setKeys] = useState([
    { id: 1, name: "Enterprise API Key - Acme Corp", key: "jin_live_9f83...a21d", rate: "100 req/min", status: "Active", created: "2026-03-15" },
    { id: 2, name: "University Campus Node - Stanford", key: "jin_live_3k92...p88f", rate: "500 req/min", status: "Active", created: "2026-04-02" },
    { id: 3, name: "Chrome Extension v2.4 Release", key: "jin_ext_v24_prod", rate: "Unlimited", status: "Active", created: "2026-06-20" },
    { id: 4, name: "Edge Extension v1.2 Beta", key: "jin_ext_edge_beta", rate: "50 req/min", status: "Active", created: "2026-07-01" },
  ]);

  const revokeKey = (id: number) => {
    setKeys(keys.filter((k) => k.id !== id));
    triggerToast("API Key Revoked Successfully");
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in max-w-4xl">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 shadow-2xl text-[13px] font-semibold">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">API Keys & Extensions</h1>
          <p className="text-[13px] text-zinc-400 mt-1">
            Manage developer access tokens, rate limits, and browser extension releases.
          </p>
        </div>
        <button
          onClick={() => triggerToast("New API Key Generated: jin_live_..." + Math.random().toString(36).slice(2, 6))}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-[13px] font-bold text-white hover:bg-violet-500 shadow-lg shadow-violet-600/25 transition-all"
        >
          <Plus size={15} />
          <span>Generate New Key</span>
        </button>
      </div>

      {/* Keys List */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] divide-y divide-[#1a1a24]">
        {keys.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-5 hover:bg-[#14141c] transition-colors">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#1a1a24] border border-[#272730]">
                <Key size={16} className="text-violet-400" />
              </div>
              <div>
                <p className="text-[13.5px] font-bold text-white">{item.name}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[11.5px] font-mono text-zinc-400">{item.key}</span>
                  <span className="text-[10.5px] text-zinc-500">•</span>
                  <span className="text-[11.5px] text-zinc-400">Rate: {item.rate}</span>
                  <span className="text-[10.5px] text-zinc-500">•</span>
                  <span className="text-[11.5px] text-zinc-500">Created {item.created}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => triggerToast("API Key Copied to Clipboard")}
                className="p-2 rounded-lg border border-[#272730] bg-[#181820] text-zinc-400 hover:text-white hover:border-[#383840] transition-all"
              >
                <Copy size={14} />
              </button>
              <button
                onClick={() => revokeKey(item.id)}
                className="px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-[11.5px] font-bold hover:bg-red-500/20 transition-all"
              >
                Revoke
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
