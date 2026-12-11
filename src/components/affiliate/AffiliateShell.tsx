"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { signOut } from "@/app/actions/auth";

const TABS = [
  { href: "/affiliate", label: "Overview", exact: true },
  { href: "/affiliate/links", label: "Links" },
  { href: "/affiliate/referrals", label: "Referrals" },
  { href: "/affiliate/commissions", label: "Commissions" },
  { href: "/affiliate/payouts", label: "Payouts" },
];

export default function AffiliateShell({
  user,
  active,
  children,
}: {
  user: { name: string; email: string };
  /** Show the dashboard tabs (only for active affiliates). */
  active: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-5 lg:px-8">
          <Logo href="/affiliate" size="sm" className="flex shrink-0 items-center" />
          <span className="rounded-md bg-ink-50 px-1.5 py-0.5 text-[0.65625rem] font-semibold uppercase tracking-wider text-ink-700 ring-1 ring-inset ring-ink-200">
            Affiliate
          </span>
          <div className="ml-auto flex items-center gap-1">
            <a href="/dashboard" className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[0.8125rem] text-stone-600 hover:bg-stone-100 hover:text-stone-900 sm:flex">
              <ArrowLeft size={14} /> JinWriter
            </a>
            <span className="hidden max-w-[200px] truncate px-2 text-[0.78125rem] text-stone-500 md:inline" title={user.email}>
              {user.name}
            </span>
            <ThemeToggle className="rounded-md" />
            <form action={signOut}>
              <button type="submit" className="rounded-md p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-800" aria-label="Sign out" title="Sign out">
                <LogOut size={15} />
              </button>
            </form>
          </div>
        </div>
        {active && (
          <nav aria-label="Affiliate dashboard" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 lg:px-6">
            {TABS.map((t) => {
              const on = isActive(t.href, t.exact);
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-[0.84375rem] transition-colors ${
                    on ? "border-ink-700 font-medium text-stone-900" : "border-transparent text-stone-500 hover:text-stone-900"
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-6xl space-y-8 px-5 py-8 lg:px-8 lg:py-10">{children}</main>
    </div>
  );
}
