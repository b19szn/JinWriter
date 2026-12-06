"use client";

import { useState } from "react";
import {
  Search,
  Plus,
  UserCheck,
  UserX,
  CheckCircle2,
} from "lucide-react";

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

export default function AdminUsers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("All");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPlan, setNewUserPlan] = useState<UserRecord["plan"]>("Pro");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const [users, setUsers] = useState<UserRecord[]>([
    { id: "usr-101", name: "Shezan Mahmud", email: "shezanmahmud2003@gmail.com", plan: "Agency", wordsUsed: 425000, wordsLimit: 9999999, status: "Active", joinDate: "2026-01-12" },
    { id: "usr-102", name: "Dr. Aris Thorne", email: "athorne@stanford.edu", plan: "Pro", wordsUsed: 128400, wordsLimit: 150000, status: "Active", joinDate: "2026-02-01" },
    { id: "usr-103", name: "Elena Rostova", email: "elena@techblog.io", plan: "Plus", wordsUsed: 42100, wordsLimit: 50000, status: "Active", joinDate: "2026-02-15" },
    { id: "usr-104", name: "Marcus Vance", email: "marcus.vance@agency.com", plan: "Starter", wordsUsed: 21000, wordsLimit: 25000, status: "Active", joinDate: "2026-03-04" },
    { id: "usr-105", name: "Sarah Jenkins", email: "sarah.j@gmail.com", plan: "Free", wordsUsed: 950, wordsLimit: 1000, status: "Active", joinDate: "2026-04-10" },
    { id: "usr-106", name: "Bot Spammer", email: "suspicious@tempmail.com", plan: "Free", wordsUsed: 1000, wordsLimit: 1000, status: "Suspended", joinDate: "2026-05-01" },
  ]);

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
    setUsers(users.map((u) => u.id === id ? { ...u, status: u.status === "Active" ? "Suspended" : "Active" } : u));
    triggerToast("User account status updated.");
  };

  const changeUserPlan = (id: string, newPlan: UserRecord["plan"]) => {
    const limitMap = { Free: 1000, Starter: 25000, Plus: 50000, Pro: 150000, Agency: 9999999 };
    setUsers(users.map((u) => u.id === id ? { ...u, plan: newPlan, wordsLimit: limitMap[newPlan] } : u));
    triggerToast(`Updated user plan to ${newPlan}.`);
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlan = planFilter === "All" || u.plan === planFilter;
    return matchesSearch && matchesPlan;
  });

  return (
    <div className="p-6 lg:p-8 space-y-6 text-zinc-100 animate-fade-in">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 shadow-2xl text-[13px] font-semibold">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">User Management</h1>
        <p className="text-[13px] text-zinc-400 mt-1">
          Search, filter, add, and manage all registered JinWriter user accounts.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[#222230] bg-[#141419] pl-10 pr-4 py-2.5 text-[13px] text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="rounded-xl border border-[#222230] bg-[#141419] px-3.5 py-2.5 text-[13px] text-white font-medium focus:outline-none cursor-pointer"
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
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-[13px] font-bold text-white hover:bg-violet-500 shadow-lg shadow-violet-600/25 transition-all"
        >
          <Plus size={15} />
          <span>Add New User</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#1e1e28] bg-[#111116] shadow-xl">
        <table className="w-full text-left text-[13px] border-collapse">
          <thead>
            <tr className="border-b border-[#1a1a24] bg-[#0d0d12] text-zinc-400 font-semibold text-[11.5px] uppercase tracking-wider">
              <th className="p-4">User</th>
              <th className="p-4">Plan</th>
              <th className="p-4">Usage / Limit</th>
              <th className="p-4">Status</th>
              <th className="p-4">Joined</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1a1a24]">
            {filteredUsers.map((u) => (
              <tr key={u.id} className="hover:bg-[#14141c] transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-white text-[13px]">{u.name}</p>
                      <p className="text-[11px] text-zinc-500">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <select
                    value={u.plan}
                    onChange={(e) => changeUserPlan(u.id, e.target.value as UserRecord["plan"])}
                    className="rounded-lg border border-[#272730] bg-[#181820] px-2 py-1 text-[12px] font-bold text-violet-300 focus:outline-none cursor-pointer"
                  >
                    <option value="Free">Free</option>
                    <option value="Starter">Starter</option>
                    <option value="Plus">Plus</option>
                    <option value="Pro">Pro</option>
                    <option value="Agency">Agency</option>
                  </select>
                </td>
                <td className="p-4 font-mono text-[12px]">
                  <span className="text-white font-semibold">{u.wordsUsed.toLocaleString()}</span>
                  <span className="text-zinc-500"> / {u.wordsLimit > 900000 ? "∞" : u.wordsLimit.toLocaleString()}</span>
                </td>
                <td className="p-4">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                    u.status === "Active"
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "bg-red-500/10 text-red-400 border border-red-500/20"
                  }`}>
                    {u.status === "Active" ? <UserCheck size={11} /> : <UserX size={11} />}
                    {u.status}
                  </span>
                </td>
                <td className="p-4 text-zinc-400 text-[12px]">{u.joinDate}</td>
                <td className="p-4 text-right">
                  <button
                    onClick={() => toggleUserStatus(u.id)}
                    className={`rounded-lg px-3 py-1.5 text-[11.5px] font-bold transition-all ${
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

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-violet-500/20 bg-[#111118] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#1e1e28] pb-3">
              <h3 className="text-lg font-bold text-white">Add New User</h3>
              <button onClick={() => setShowAddUserModal(false)} className="text-zinc-400 hover:text-white text-lg">✕</button>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-zinc-300">Full Name</label>
                <input type="text" placeholder="e.g. Alex Rivera" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white focus:border-violet-500 focus:outline-none" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-zinc-300">Email Address</label>
                <input type="email" placeholder="alex@company.com" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white focus:border-violet-500 focus:outline-none" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-zinc-300">Assigned Plan</label>
                <select value={newUserPlan} onChange={(e) => setNewUserPlan(e.target.value as UserRecord["plan"])} className="w-full rounded-xl border border-[#272730] bg-[#181820] p-2.5 text-[13px] text-white font-semibold focus:outline-none cursor-pointer">
                  <option value="Free">Free</option>
                  <option value="Starter">Starter ($15/mo)</option>
                  <option value="Plus">Plus ($35/mo)</option>
                  <option value="Pro">Pro ($29/mo)</option>
                  <option value="Agency">Agency ($79/mo)</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button onClick={() => setShowAddUserModal(false)} className="rounded-lg border border-[#272730] px-4 py-2 text-[12.5px] font-medium text-zinc-400 hover:text-white">Cancel</button>
                <button onClick={handleAddUser} className="rounded-lg bg-violet-600 px-5 py-2 text-[12.5px] font-bold text-white hover:bg-violet-500 shadow-md">Create User</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
