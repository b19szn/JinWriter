"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Moon, Bell, Megaphone, Search, Zap, Sparkles, Settings, X } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { NAV_WORKSPACE, NAV_ACCOUNT, NAV_HELP, USER_PROFILE } from "@/lib/constants";

const iconBtn =
  "relative flex h-9 w-9 items-center justify-center rounded-full text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors";

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(true);

  const isActive = (href: string, id: string) =>
    id === "dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-paper/90 backdrop-blur-xl">
      {/* Row 1: brand, search, account */}
      <div className="flex h-14 items-center gap-4 px-5 lg:px-8">
        <a
          href="/dashboard"
          onClick={(e) => {
            e.preventDefault();
            window.location.href = "/dashboard";
          }}
          className="shrink-0 hover:opacity-90 transition-opacity"
          title="Refresh Dashboard"
        >
          <Logo size="sm" />
        </a>

        <span className="hidden lg:inline-flex items-center gap-1.5 text-[11.5px] text-stone-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Jin Engine Active
        </span>

        {/* Search */}
        <div className="hidden md:flex flex-1 justify-center">
          <label className="relative flex w-full max-w-sm items-center">
            <Search size={14} className="absolute left-3.5 text-stone-400" />
            <input
              type="text"
              placeholder="Command palette or search..."
              className="w-full rounded-full border border-stone-200 bg-white/70 pl-9 pr-10 py-1.5 text-[12.5px] text-stone-900 placeholder:text-stone-400 hover:border-stone-300 focus:border-ink-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink-100 transition-colors"
            />
            <kbd className="absolute right-2.5 rounded border border-stone-200 bg-stone-50 px-1.5 text-[10px] font-mono text-stone-400">
              ⌘K
            </kbd>
          </label>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          {/* Credits */}
          <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/70 px-3 py-1 text-[11.5px] font-medium text-stone-700">
            <Zap size={12} className="text-ink-600" />
            <span className="tabular-nums">35,750 / 50k</span>
            <span className="text-stone-400">credits</span>
          </div>

          {/* Plan */}
          <span className="hidden xl:inline-flex items-center gap-1 rounded-full bg-amber-100/70 px-3 py-1 text-[11px] font-semibold text-amber-900">
            <Sparkles size={12} className="text-amber-600" /> TITAN VIP
          </span>

          <button className={iconBtn} title="Changelog v5.2">
            <Megaphone size={15} />
          </button>
          <button className={iconBtn} title="Notifications">
            <Bell size={15} />
            <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-ink-600" />
          </button>
          <button className={iconBtn} title="Toggle theme">
            <Moon size={15} />
          </button>

          {/* Avatar + menu */}
          <div className="relative ml-1">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="relative flex h-8 w-8 items-center justify-center rounded-full bg-ink-700 text-[12px] font-semibold text-white ring-2 ring-paper hover:ring-ink-200 transition"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              {USER_PROFILE.avatar}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-paper" />
            </button>

            {menuOpen && (
              <>
                <button
                  className="fixed inset-0 z-40 cursor-default"
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute right-0 top-11 z-50 w-64 rounded-lg border border-stone-200 bg-white p-2 shadow-[0_16px_40px_-12px_rgba(28,25,23,0.25)] animate-fade-in"
                >
                  <div className="px-3 py-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[13.5px] font-semibold text-stone-900 truncate">
                        {USER_PROFILE.name}
                      </p>
                      <span className="rounded-full bg-ink-50 px-2 py-0.5 text-[10px] font-semibold text-ink-700">
                        Pro
                      </span>
                    </div>
                    <div className="mt-2 h-1 rounded-full bg-stone-100">
                      <div className="h-full w-[71%] rounded-full bg-ink-600" />
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500 tabular-nums">35.7k / 50k words used</p>
                  </div>

                  {[
                    { title: "Account", items: NAV_ACCOUNT },
                    { title: "Help", items: NAV_HELP },
                  ].map((group) => (
                    <div key={group.title} className="border-t border-stone-100 py-1.5">
                      <p className="px-3 pb-1 pt-1 text-[10.5px] font-medium uppercase tracking-wider text-stone-400">
                        {group.title}
                      </p>
                      {group.items.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                        >
                          <item.icon size={15} className="text-stone-400" />
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  ))}

                  <div className="border-t border-stone-100 pt-1.5">
                    <button className="flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] text-stone-700 hover:bg-stone-100 hover:text-stone-900">
                      <Settings size={15} className="text-stone-400" />
                      Settings
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: workspace tabs + release note */}
      <div className="flex items-center gap-6 px-5 lg:px-8">
        <nav className="flex items-center gap-1 overflow-x-auto -mb-px">
          {NAV_WORKSPACE.map((item) => {
            const active = isActive(item.href, item.id);
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] transition-colors ${
                  active
                    ? "border-ink-700 text-stone-900 font-semibold"
                    : "border-transparent text-stone-500 hover:text-stone-900"
                }`}
              >
                <item.icon size={15} className={active ? "text-ink-700" : "text-stone-400"} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {noticeOpen && (
          <div className="ml-auto hidden md:flex items-center gap-2 text-[12px] text-stone-500">
            <span>Jin 5.2 is now live: stronger readability &amp; coherence.</span>
            <button className="font-semibold text-ink-700 hover:text-ink-800 underline underline-offset-2">
              View changelog
            </button>
            <button
              onClick={() => setNoticeOpen(false)}
              className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              aria-label="Dismiss"
            >
              <X size={12} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
