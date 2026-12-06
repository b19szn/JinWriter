"use client";

import { useState } from "react";
import {
  ShieldCheck,
  Users,
  Cpu,
  CreditCard,
  Key,
  Activity,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  Server,
  Zap,
  Sliders,
  RefreshCw,
  Lock,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  FileText,
  Sparkles,
  ArrowUpRight,
  Database,
  BarChart3,
  Download,
  Settings,
} from "lucide-react";
import Link from "next/link";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  plan: "Free" | "Starter" | "Plus" | "Pro" | "Agency";
  wordsUsed: number;
  wordsLimit: number;
  status: "Active" | "Suspended";
  joinDate: string;
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<
    "overview" | "users" | "engine" | "api" | "financials" | "logs"
  >("overview");

  // User Management State
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("All");
  const [users, setUsers] = useState<UserRecord[]>([
    {
      id: "usr-101",
      name: "Shezan Mahmud",
      email: "shezanmahmud2003@gmail.com",
      plan: "Agency",
      wordsUsed: 425000,
      wordsLimit: 9999999,
      status: "Active",
      joinDate: "2026-01-12",
    },
    {
      id: "usr-102",
      name: "Dr. Aris Thorne",
      email: "athorne@stanford.edu",
      plan: "Pro",
      wordsUsed: 128400,
      wordsLimit: 150000,
      status: "Active",
      joinDate: "2026-02-01",
    },
    {
      id: "usr-103",
      name: "Elena Rostova",
      email: "elena@techblog.io",
      plan: "Plus",
      wordsUsed: 42100,
      wordsLimit: 50000,
      status: "Active",
      joinDate: "2026-02-15",
    },
    {
      id: "usr-104",
      name: "Marcus Vance",
      email: "marcus.vance@agency.com",
      plan: "Starter",
      wordsUsed: 21000,
      wordsLimit: 25000,
      status: "Active",
      joinDate: "2026-03-04",
    },
    {
      id: "usr-105",
      name: "Sarah Jenkins",
      email: "sarah.j@gmail.com",
      plan: "Free",
      wordsUsed: 950,
      wordsLimit: 1000,
      status: "Active",
      joinDate: "2026-04-10",
    },
    {
      id: "usr-106",
      name: "Bot Spammer",
      email: "suspicious@tempmail.com",
      plan: "Free",
      wordsUsed: 1000,
      wordsLimit: 1000,
      status: "Suspended",
      joinDate: "2026-05-01",
    },
  ]);

  // Admin Engine Controls State
  const [engineConfig, setEngineConfig] = useState({
    defaultModel: "jin-pro",
    defaultLevel: 8,
    citationSafeguard: true,
    turboModeGlobal: true,
    antiWatermarkPurge: true,
    freeLimitWords: 1000,
    starterLimitWords: 25000,
    proLimitWords: 150000,
    turnitinPassGuarantee: 99.8,
  });

  // Modal State
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPlan, setNewUserPlan] = useState<UserRecord["plan"]>("Pro");

  // Notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleAddUser = () => {
    if (!newUserName.trim() || !newUserEmail.trim()) return;
    const limitMap = { Free: 1000, Starter: 25000, Plus: 50000, Pro: 150000, Agency: 9999999 };
    const newUser: UserRecord = {
      id: `usr-${Date.now().toString().slice(-4)}`,
      name: newUserName,
      email: newUserEmail,
      plan: newUserPlan,
      wordsUsed: 0,
      wordsLimit: limitMap[newUserPlan],
      status: "Active",
      joinDate: new Date().toISOString().split("T")[0],
    };
    setUsers([newUser, ...users]);
    setShowAddUserModal(false);
    setNewUserName("");
    setNewUserEmail("");
    triggerToast(`Added user ${newUserName} successfully!`);
  };

  const toggleUserStatus = (id: string) => {
    setUsers(
      users.map((u) =>
        u.id === id
          ? { ...u, status: u.status === "Active" ? "Suspended" : "Active" }
          : u
      )
    );
    triggerToast("User account status updated.");
  };

  const changeUserPlan = (id: string, newPlan: UserRecord["plan"]) => {
    const limitMap = { Free: 1000, Starter: 25000, Plus: 50000, Pro: 150000, Agency: 9999999 };
    setUsers(
      users.map((u) =>
        u.id === id
          ? { ...u, plan: newPlan, wordsLimit: limitMap[newPlan] }
          : u
      )
    );
    triggerToast(`Updated user plan to ${newPlan}.`);
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlan = planFilter === "All" || u.plan === planFilter;
    return matchesSearch && matchesPlan;
  });

  return (
    <div className="flex flex-col flex-1 min-h-screen bg-[#09090d] text-zinc-100 selection:bg-violet-500/30 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 shadow-2xl animate-bounce text-[13px] font-semibold">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#1c1c24] bg-[#0c0c12]/90 backdrop-blur-xl px-6 py-4 lg:px-10">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-purple-600 shadow-lg shadow-violet-600/30 border border-violet-400/30">
              <ShieldCheck size={22} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[17px] font-bold tracking-tight text-white">
                  JinWriter Admin Command
                </span>
                <span className="rounded-full bg-violet-500/20 border border-violet-500/30 px-2 py-0.5 text-[10px] font-extrabold text-violet-300">
                  SUPERADMIN
                </span>
              </div>
              <p className="text-[11.5px] text-zinc-400">Full System Control & Engine Governance</p>
            </div>
          </Link>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11.5px] font-bold text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Jin Engine 5.2 Cluster: 100% Operational</span>
          </div>

          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 rounded-xl border border-[#272730] bg-[#141419] px-3.5 py-2 text-[12.5px] font-semibold text-zinc-300 hover:text-white hover:border-[#383844] transition-all"
          >
            Exit to User Dashboard
          </Link>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 lg:p-10 space-y-8">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#1c1c24] pb-4 overflow-x-auto">
          {[
            { id: "overview", label: "Overview & Health", icon: Activity },
            { id: "users", label: "User Management", icon: Users },
            { id: "engine", label: "Jin AI Engine Controls", icon: Cpu },
            { id: "api", label: "API Keys & Extensions", icon: Key },
            { id: "financials", label: "Revenue & Plans", icon: CreditCard },
            { id: "logs", label: "Audit & Security Logs", icon: FileText },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-600/30"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-[#141419]"
              }`}
            >
              <tab.icon size={15} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW & SYSTEM HEALTH */}
        {activeTab === "overview" && (
          <div className="space-y-8 animate-fade-in">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[12px] font-semibold uppercase tracking-wider">Total Active Users</span>
                  <Users size={18} className="text-violet-400" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-black text-white">12,480</span>
                  <span className="text-[11.5px] font-bold text-emerald-400 flex items-center gap-0.5">
                    <TrendingUp size={13} /> +18.4%
                  </span>
                </div>
                <p className="text-[11.5px] text-zinc-500">1,240 new signups this week</p>
              </div>

              <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[12px] font-semibold uppercase tracking-wider">Monthly Revenue (MRR)</span>
                  <CreditCard size={18} className="text-emerald-400" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-black text-white">$42,850</span>
                  <span className="text-[11.5px] font-bold text-emerald-400 flex items-center gap-0.5">
                    <TrendingUp size={13} /> +24.1%
                  </span>
                </div>
                <p className="text-[11.5px] text-zinc-500">842 Pro & Agency subscriptions</p>
              </div>

              <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[12px] font-semibold uppercase tracking-wider">Words Humanized Today</span>
                  <Cpu size={18} className="text-cyan-400" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-black text-white">2.4M</span>
                  <span className="text-[11.5px] font-bold text-cyan-400">Avg 0.6s / request</span>
                </div>
                <p className="text-[11.5px] text-zinc-500">18,920 total execution calls</p>
              </div>

              <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[12px] font-semibold uppercase tracking-wider">Turnitin Pass Rate</span>
                  <ShieldCheck size={18} className="text-amber-400" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-black text-white">99.8%</span>
                  <span className="text-[11.5px] font-bold text-emerald-400">Target Achieved</span>
                </div>
                <p className="text-[11.5px] text-zinc-500">0 refund requests past 30 days</p>
              </div>
            </div>

            {/* System Status Cluster Status Bar */}
            <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-6 space-y-4 shadow-xl">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Server size={18} className="text-violet-400" />
                <span>Jin AI Infrastructure & Pipeline Health</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-[#1e1e26] bg-[#0c0c10] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-white">Jin Engine v5.2 Primary Cluster</span>
                    <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">HEALTHY</span>
                  </div>
                  <div className="flex items-center justify-between text-[11.5px] text-zinc-400">
                    <span>Latency: 42ms</span>
                    <span>CPU Load: 28%</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#1e1e26] bg-[#0c0c10] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-white">Jin Turbo Pipeline (Sub-1s)</span>
                    <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">ONLINE</span>
                  </div>
                  <div className="flex items-center justify-between text-[11.5px] text-zinc-400">
                    <span>Speed: 890ms/1k w</span>
                    <span>GPU Load: 45%</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#1e1e26] bg-[#0c0c10] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-white">Forensic Watermark Purger</span>
                    <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">ACTIVE</span>
                  </div>
                  <div className="flex items-center justify-between text-[11.5px] text-zinc-400">
                    <span>Purged Tokens: 142k</span>
                    <span>Queue: 0 msgs</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USER MANAGEMENT */}
        {activeTab === "users" && (
          <div className="space-y-6 animate-fade-in">
            {/* Header Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search size={15} className="absolute left-3.5 top-3 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search user name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-[#272730] bg-[#121217] pl-10 pr-4 py-2 text-[13px] text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
                  />
                </div>

                <select
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                  className="rounded-xl border border-[#272730] bg-[#121217] px-3 py-2 text-[13px] text-white font-medium focus:outline-none"
                >
                  <option value="All">All Plans</option>
                  <option value="Free">Free</option>
                  <option value="Starter">Starter</option>
                  <option value="Plus">Plus</option>
                  <option value="Pro">Pro</option>
                  <option value="Agency">Agency</option>
                </select>
              </div>

              <button
                onClick={() => setShowAddUserModal(true)}
                className="btn-hover flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-[13px] font-bold text-white hover:bg-violet-500 shadow-lg shadow-violet-600/30"
              >
                <Plus size={16} />
                <span>Add New User</span>
              </button>
            </div>

            {/* Users Table */}
            <div className="overflow-x-auto rounded-2xl border border-[#22222a] bg-[#121217] shadow-xl">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="border-b border-[#1c1c24] bg-[#0e0e13] text-zinc-400 font-semibold">
                    <th className="p-4">User</th>
                    <th className="p-4">Plan Tier</th>
                    <th className="p-4">Usage / Limit</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Joined Date</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c1c24]">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#16161d] transition-colors">
                      <td className="p-4">
                        <div>
                          <p className="font-bold text-white">{u.name}</p>
                          <p className="text-[11.5px] text-zinc-400">{u.email}</p>
                        </div>
                      </td>
                      <td className="p-4">
                        <select
                          value={u.plan}
                          onChange={(e) => changeUserPlan(u.id, e.target.value as any)}
                          className="rounded-lg border border-[#272730] bg-[#181820] px-2.5 py-1 text-[12px] font-bold text-violet-300 focus:outline-none cursor-pointer"
                        >
                          <option value="Free">Free</option>
                          <option value="Starter">Starter</option>
                          <option value="Plus">Plus</option>
                          <option value="Pro">Pro</option>
                          <option value="Agency">Agency</option>
                        </select>
                      </td>
                      <td className="p-4 font-mono text-[12px]">
                        <span className="text-white font-semibold">
                          {u.wordsUsed.toLocaleString()}
                        </span>
                        <span className="text-zinc-500">
                          {" "}
                          / {u.wordsLimit > 900000 ? "∞" : u.wordsLimit.toLocaleString()} words
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                            u.status === "Active"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-red-500/10 text-red-400 border border-red-500/20"
                          }`}
                        >
                          {u.status === "Active" ? <UserCheck size={12} /> : <UserX size={12} />}
                          {u.status}
                        </span>
                      </td>
                      <td className="p-4 text-zinc-400 text-[12px]">{u.joinDate}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => toggleUserStatus(u.id)}
                          className={`rounded-lg px-3 py-1 text-[12px] font-bold transition-all ${
                            u.status === "Active"
                              ? "border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                              : "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                          }`}
                        >
                          {u.status === "Active" ? "Suspend" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: JIN ENGINE CONTROLS */}
        {activeTab === "engine" && (
          <div className="space-y-6 animate-fade-in max-w-4xl">
            <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-6 space-y-6 shadow-xl">
              <div className="border-b border-[#1c1c24] pb-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sliders size={18} className="text-violet-400" />
                  <span>Global Jin Engine v5.2 Governance Parameters</span>
                </h3>
                <p className="text-[12.5px] text-zinc-400 mt-1">
                  Adjust default model settings, strength levels, and citation protection rules across all users.
                </p>
              </div>

              {/* Model & Strength Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[13px] font-semibold text-white">Default Model Engine</label>
                  <select
                    value={engineConfig.defaultModel}
                    onChange={(e) =>
                      setEngineConfig({ ...engineConfig, defaultModel: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#272730] bg-[#181820] p-3 text-[13px] font-semibold text-white focus:border-violet-500 focus:outline-none"
                  >
                    <option value="jin-pro">Jin 5.2 Pro Engine (Recommended)</option>
                    <option value="jin-mini">Jin 5.2 Mini Engine (Fast)</option>
                    <option value="legacy">Legacy 4.0 Engine</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[13px] font-semibold text-white">
                    Default Humanization Strength Level: Level {engineConfig.defaultLevel}
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={engineConfig.defaultLevel}
                    onChange={(e) =>
                      setEngineConfig({
                        ...engineConfig,
                        defaultLevel: parseInt(e.target.value),
                      })
                    }
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-zinc-500">
                    <span>Level 1 (Light)</span>
                    <span>Level 5 (Balanced)</span>
                    <span>Level 10 (Maximum)</span>
                  </div>
                </div>
              </div>

              {/* Security Toggles */}
              <div className="space-y-4 pt-4 border-t border-[#1c1c24]">
                <h4 className="text-[13.5px] font-bold text-white">Safeguards & Features</h4>

                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#1e1e26] bg-[#0d0d12]">
                  <div>
                    <p className="text-[13px] font-bold text-white">Smart Citation Protection (APA/MLA)</p>
                    <p className="text-[11.5px] text-zinc-400">Preserves academic citations and bracket references intact during rewrites</p>
                  </div>
                  <button
                    onClick={() =>
                      setEngineConfig({
                        ...engineConfig,
                        citationSafeguard: !engineConfig.citationSafeguard,
                      })
                    }
                    className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
                      engineConfig.citationSafeguard ? "bg-violet-600" : "bg-[#272730]"
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white transition-transform ${
                        engineConfig.citationSafeguard ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#1e1e26] bg-[#0d0d12]">
                  <div>
                    <p className="text-[13px] font-bold text-white">Sub-1s Jin Turbo Pipeline Acceleration</p>
                    <p className="text-[11.5px] text-zinc-400">Enable high-throughput GPU inference pool for Pro & Agency subscribers</p>
                  </div>
                  <button
                    onClick={() =>
                      setEngineConfig({
                        ...engineConfig,
                        turboModeGlobal: !engineConfig.turboModeGlobal,
                      })
                    }
                    className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
                      engineConfig.turboModeGlobal ? "bg-violet-600" : "bg-[#272730]"
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white transition-transform ${
                        engineConfig.turboModeGlobal ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <button
                onClick={() => triggerToast("Jin Engine Configuration Saved Globally!")}
                className="btn-hover w-full rounded-xl bg-violet-600 py-3 text-[13.5px] font-bold text-white hover:bg-violet-500 transition-all shadow-lg shadow-violet-600/30"
              >
                Save Engine Configurations
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: API & EXTENSIONS */}
        {activeTab === "api" && (
          <div className="space-y-6 animate-fade-in max-w-4xl">
            <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-6 space-y-6 shadow-xl">
              <div className="border-b border-[#1c1c24] pb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Key size={18} className="text-violet-400" />
                    <span>Active Developer API Keys & Browser Extensions</span>
                  </h3>
                  <p className="text-[12.5px] text-zinc-400 mt-1">
                    Manage API access tokens for external integrations and Chrome / Edge extension releases.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { name: "Enterprise API Key - Acme Corp", key: "jin_live_9f83...a21", rate: "100 req/min", status: "Active" },
                  { name: "University Campus Node - Stanford", key: "jin_live_3k92...p88", rate: "500 req/min", status: "Active" },
                  { name: "Chrome Extension v2.4 Release", key: "jin_ext_v24_prod", rate: "Unlimited", status: "Active" },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 rounded-xl border border-[#1e1e26] bg-[#0c0c10]">
                    <div>
                      <p className="text-[13.5px] font-bold text-white">{item.name}</p>
                      <p className="text-[11.5px] font-mono text-zinc-400">{item.key} • Limit: {item.rate}</p>
                    </div>
                    <button
                      onClick={() => triggerToast("API Key Revoked")}
                      className="px-3 py-1 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-[12px] font-bold hover:bg-red-500/20"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: REVENUE & PLANS */}
        {activeTab === "financials" && (
          <div className="space-y-6 animate-fade-in max-w-4xl">
            <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-6 space-y-6 shadow-xl">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <CreditCard size={18} className="text-emerald-400" />
                <span>Subscription Plan Tiers & Billing Config</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { name: "Starter", monthly: "$15/mo", annual: "$9/mo", words: "25k words" },
                  { name: "Pro Writer", monthly: "$29/mo", annual: "$17/mo", words: "150k words" },
                  { name: "Agency", monthly: "$79/mo", annual: "$45/mo", words: "Unlimited" },
                ].map((plan) => (
                  <div key={plan.name} className="rounded-xl border border-[#1e1e26] bg-[#0c0c10] p-4 space-y-3">
                    <h4 className="font-bold text-white text-[15px]">{plan.name}</h4>
                    <div className="text-[12.5px] text-zinc-300 space-y-1">
                      <p>Monthly Price: <span className="font-bold text-white">{plan.monthly}</span></p>
                      <p>Annual Price: <span className="font-bold text-emerald-400">{plan.annual}</span></p>
                      <p>Quota: <span className="font-bold text-violet-300">{plan.words}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: AUDIT & SECURITY LOGS */}
        {activeTab === "logs" && (
          <div className="space-y-6 animate-fade-in">
            <div className="rounded-2xl border border-[#22222a] bg-[#121217] p-6 space-y-4 shadow-xl font-mono text-[12px]">
              <div className="flex items-center justify-between border-b border-[#1c1c24] pb-3 text-zinc-400 font-sans">
                <span className="font-bold text-white flex items-center gap-2">
                  <FileText size={16} className="text-violet-400" /> Real-Time Forensic Security Audit Trail
                </span>
                <span className="text-[11px] text-emerald-400">Live Streaming</span>
              </div>

              <div className="space-y-2 text-zinc-300">
                <p><span className="text-zinc-500">[12:42:01]</span> <span className="text-emerald-400">[SUCCESS]</span> Humanized 1,420 words for Shezan Mahmud (Turnitin bypass: 100%).</p>
                <p><span className="text-zinc-500">[12:41:45]</span> <span className="text-emerald-400">[SUCCESS]</span> Generated Turnitin Audit PDF Certificate #JIN-88921.</p>
                <p><span className="text-zinc-500">[12:40:12]</span> <span className="text-amber-400">[PURGE]</span> Purged 14 Claude watermark tokens from input stream.</p>
                <p><span className="text-zinc-500">[12:38:50]</span> <span className="text-emerald-400">[AUTH]</span> Superadmin logged into JinWriter Admin Command Console.</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Add New User */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="relative w-full max-w-md rounded-2xl border border-violet-500/30 bg-[#121218] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#1f1f28] pb-3">
              <h3 className="text-lg font-bold text-white">Add New User</h3>
              <button
                onClick={() => setShowAddUserModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-zinc-300">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Alex Rivera"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2 text-[13px] text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-zinc-300">Email Address</label>
                <input
                  type="email"
                  placeholder="alex@company.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2 text-[13px] text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-zinc-300">Assigned Plan Tier</label>
                <select
                  value={newUserPlan}
                  onChange={(e) => setNewUserPlan(e.target.value as any)}
                  className="w-full rounded-xl border border-[#272730] bg-[#181820] p-2 text-[13px] text-white font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="Free">Free ($0/mo)</option>
                  <option value="Starter">Starter ($15/mo)</option>
                  <option value="Plus">Plus ($35/mo)</option>
                  <option value="Pro">Pro ($29/mo)</option>
                  <option value="Agency">Agency ($79/mo)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setShowAddUserModal(false)}
                  className="rounded-lg border border-[#272730] px-4 py-2 text-[12.5px] font-medium text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddUser}
                  className="rounded-lg bg-violet-600 px-5 py-2 text-[12.5px] font-bold text-white hover:bg-violet-500 shadow-md"
                >
                  Create User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
