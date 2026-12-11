"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Handshake, LogOut, ShieldCheck } from "lucide-react";
import { useCurrentUser } from "@/components/auth/UserProvider";
import { signOut } from "@/app/actions/auth";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { NAV_WORKSPACE, NAV_ACCOUNT, NAV_HELP } from "@/lib/constants";

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useCurrentUser();
  const displayName = user?.name || user?.email || "Account";
  const initial = displayName.charAt(0).toUpperCase();

  // Escape closes the account menu, as it does for any menu.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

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
                aria-current={active ? "page" : undefined}
                className={`flex h-full items-center justify-center whitespace-nowrap border-b-2 px-1 text-[0.8125rem] transition-colors md:shrink-0 md:px-3 md:text-[0.84375rem] ${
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
          {user?.plan && (
            <Link
              href="/dashboard/billing"
              title={`Today: ${user.plan.usedHumanize} of ${user.plan.humanizePerDay} humanizations, ${user.plan.usedScans} of ${user.plan.scansPerDay} AI scans, ${user.plan.usedWrites} of ${user.plan.writesPerDay} AI Writer messages`}
              className="hidden items-center gap-2 rounded-full border border-stone-200 bg-white/70 py-1 pl-1 pr-3 text-[0.78125rem] text-stone-600 hover:border-stone-300 hover:text-stone-900 sm:flex"
            >
              <span
                className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${
                  user.plan.paid ? "bg-ink-700 text-white" : "bg-stone-100 text-stone-700"
                }`}
              >
                {user.plan.name}
              </span>
              <span className="tabular-nums">
                {user.plan.usedHumanize}/{user.plan.humanizePerDay} today
              </span>
              {!user.plan.paid && <span className="font-medium text-ink-700">Upgrade</span>}
            </Link>
          )}

          <ThemeToggle className="-mr-2" />

          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-700 text-[0.75rem] font-semibold text-white hover:bg-ink-800 transition-colors"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
            >
              {initial}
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
                    <p className="text-[0.84375rem] font-medium text-stone-900 truncate">{displayName}</p>
                    {user && displayName !== user.email && (
                      <p className="mt-0.5 text-[0.75rem] text-stone-500 truncate">{user.email}</p>
                    )}
                  </div>

                  <div className="border-t border-stone-100 py-1">
                      {[...NAV_ACCOUNT, ...NAV_HELP].map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className="block rounded-md px-3 py-1.5 text-[0.8125rem] text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                        >
                          {item.label}
                        </Link>
                      ))}
                  </div>

                  {user?.affiliateMenu && (
                    <div className="border-t border-stone-100 py-1">
                      <a
                        href="/affiliate"
                        className="flex items-center gap-2 rounded-md px-3 py-1.5 text-[0.8125rem] text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                      >
                        <Handshake size={14} className="text-stone-400" />
                        {user.affiliateMenu}
                      </a>
                    </div>
                  )}

                  {user?.isAdmin && (
                    <div className="border-t border-stone-100 py-1">
                      <a
                        href="/admin"
                        className="flex items-center gap-2 rounded-md px-3 py-1.5 text-[0.8125rem] font-medium text-ink-700 hover:bg-ink-50"
                      >
                        <ShieldCheck size={14} />
                        Admin panel
                      </a>
                    </div>
                  )}

                  <div className="border-t border-stone-100 pt-1">
                    <form action={signOut}>
                      <button
                        type="submit"
                      className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-[0.8125rem] text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                    >
                      <LogOut size={14} className="text-stone-400" />
                      Sign out
                    </button>
                    </form>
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
