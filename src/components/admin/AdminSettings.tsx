"use client";

import { useState } from "react";
import { Settings, CheckCircle2, Globe, Lock, Bell, Database } from "lucide-react";

export default function AdminSettings() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState({
    siteName: "JinWriter",
    siteTagline: "Undetectable AI Writer",
    maintenanceMode: false,
    registrationOpen: true,
    emailNotifications: true,
    autoSuspendSpam: true,
    maxLoginAttempts: 5,
    sessionTimeout: 30,
  });

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const Toggle = ({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: () => void }) => (
    <div className="flex items-center justify-between p-4 rounded-xl border border-[#1a1a24] bg-[#0c0c10] hover:border-[#272730] transition-colors">
      <div className="pr-4">
        <p className="text-[13px] font-bold text-white">{label}</p>
        <p className="text-[11.5px] text-zinc-400 mt-0.5">{desc}</p>
      </div>
      <button
        onClick={onChange}
        className={`h-6 w-11 rounded-full p-0.5 transition-colors flex-shrink-0 ${value ? "bg-violet-600" : "bg-[#272730]"}`}
      >
        <div className={`h-5 w-5 rounded-full bg-white transition-transform shadow-sm ${value ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );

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
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">System Settings</h1>
        <p className="text-[13px] text-zinc-400 mt-1">
          Configure global platform settings, security policies, and system behavior.
        </p>
      </div>

      {/* General Settings */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#1a1a24] pb-4">
          <Globe size={17} className="text-violet-400" />
          <h3 className="text-[15px] font-bold text-white">General</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Site Name</label>
            <input
              type="text"
              value={settings.siteName}
              onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
              className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Tagline</label>
            <input
              type="text"
              value={settings.siteTagline}
              onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })}
              className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Security Settings */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#1a1a24] pb-4">
          <Lock size={17} className="text-violet-400" />
          <h3 className="text-[15px] font-bold text-white">Security & Access</h3>
        </div>

        <div className="space-y-3">
          <Toggle
            label="Maintenance Mode"
            desc="Temporarily disable public access — only admins can view the site"
            value={settings.maintenanceMode}
            onChange={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
          />
          <Toggle
            label="Open Registration"
            desc="Allow new users to sign up for JinWriter accounts"
            value={settings.registrationOpen}
            onChange={() => setSettings({ ...settings, registrationOpen: !settings.registrationOpen })}
          />
          <Toggle
            label="Auto-Suspend Spam Accounts"
            desc="Automatically suspend accounts that exceed rate limits repeatedly"
            value={settings.autoSuspendSpam}
            onChange={() => setSettings({ ...settings, autoSuspendSpam: !settings.autoSuspendSpam })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Max Login Attempts</label>
            <input
              type="number"
              value={settings.maxLoginAttempts}
              onChange={(e) => setSettings({ ...settings, maxLoginAttempts: parseInt(e.target.value) || 0 })}
              className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-zinc-300">Session Timeout (minutes)</label>
            <input
              type="number"
              value={settings.sessionTimeout}
              onChange={(e) => setSettings({ ...settings, sessionTimeout: parseInt(e.target.value) || 0 })}
              className="w-full rounded-xl border border-[#272730] bg-[#181820] px-3.5 py-2.5 text-[13px] text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-2xl border border-[#1e1e28] bg-[#111116] p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#1a1a24] pb-4">
          <Bell size={17} className="text-violet-400" />
          <h3 className="text-[15px] font-bold text-white">Notifications</h3>
        </div>

        <Toggle
          label="Email Notifications for Admin Events"
          desc="Receive email alerts for new signups, suspensions, and billing events"
          value={settings.emailNotifications}
          onChange={() => setSettings({ ...settings, emailNotifications: !settings.emailNotifications })}
        />
      </div>

      {/* Save */}
      <button
        onClick={() => triggerToast("System Settings Saved Successfully!")}
        className="w-full max-w-4xl rounded-xl bg-violet-600 py-3 text-[13.5px] font-bold text-white hover:bg-violet-500 transition-all shadow-lg shadow-violet-600/25"
      >
        Save All Settings
      </button>
    </div>
  );
}
