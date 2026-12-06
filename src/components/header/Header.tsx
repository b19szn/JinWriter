"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Settings } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { NAV_WORKSPACE, NAV_ACCOUNT, NAV_HELP, USER_PROFILE } from "@/lib/constants";

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string, id: string) =>
    id === "dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-paper/90 backdrop-blur-xl">
      {/* Mobile: two rows (brand + account, then full-width tabs). md+: one row. */}
      <div className="flex flex-wrap items-center gap-x-8 px-5 md:h-14 md:flex-nowrap lg:px-8">
        <Logo href="/dashboard" size="sm" className="flex h-14 shrink-0 items-center" />

        <nav className="order-last -mx-5 grid h-11 w-[calc(100%+2.5rem)] grid-cols-4 border-t border-stone-200/70 md:order-none md:mx-0 md:flex md:h-full md:w-auto md:gap-1 md:border-0">
          {NAV_WORKSPACE.map((item) => {
            const active = isActive(item.href, item.id);
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex h-full items-center justify-center whitespace-nowrap border-b-2 px-1 text-[13px] transition-colors md:shrink-0 md:px-3 md:text-[13.5px] ${
                  active
                    ? "border-ink-700 text-stone-900 font-medium"
                    : "border-transparent text-stone-500 hover:text-stone-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-4">
          <span className="hidden sm:inline text-[12.5px] text-stone-500 tabular-nums">
            35,750 / 50k credits
          </span>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-700 text-[12px] font-semibold text-white hover:bg-ink-800 transition-colors"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              {USER_PROFILE.avatar}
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
                  className="absolute right-0 top-11 z-50 w-60 rounded-lg border border-stone-200 bg-white p-2 shadow-[0_16px_40px_-12px_rgba(28,25,23,0.2)] animate-fade-in"
                >
                  <div className="px-3 py-2">
                    <p className="text-[13.5px] font-medium text-stone-900 truncate">{USER_PROFILE.name}</p>
                    <p className="mt-0.5 text-[12px] text-stone-500 tabular-nums">Pro · 35.7k / 50k words</p>
                  </div>

                  <div className="border-t border-stone-100 py-1">
                      {[...NAV_ACCOUNT, ...NAV_HELP].map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className="block rounded-md px-3 py-1.5 text-[13px] text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                        >
                          {item.label}
                        </Link>
                      ))}
                  </div>

                  <div className="border-t border-stone-100 pt-1">
                    <button className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-[13px] text-stone-700 hover:bg-stone-100 hover:text-stone-900">
                      <Settings size={14} className="text-stone-400" />
                      Settings
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
