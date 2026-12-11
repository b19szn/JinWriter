"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  MonitorSmartphone,
  ScrollText,
  SlidersHorizontal,
  Receipt,
  Layers,
  Plug,
  Bot,
  Handshake,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { signOut } from "@/app/actions/auth";
import { Avatar } from "./ui";

const NAV: { href: string; label: string; icon: LucideIcon; exact?: boolean }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/payments", label: "Payments", icon: Receipt },
  { href: "/admin/plans", label: "Plans & pricing", icon: Layers },
  { href: "/admin/gateways", label: "Payment gateways", icon: Plug },
  { href: "/admin/ai", label: "AI models", icon: Bot },
  { href: "/admin/affiliates", label: "Affiliates", icon: Handshake },
  { href: "/admin/sessions", label: "Sessions", icon: MonitorSmartphone },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
  { href: "/admin/settings", label: "Site settings", icon: SlidersHorizontal },
];

interface ShellProps {
  admin: { name: string; email: string };
  /** Small live indicators shown next to nav items, e.g. maintenance mode. */
  flags: { maintenance: boolean; signupsClosed: boolean; paymentsToReview: number; affiliateTodo: number };
  children: React.ReactNode;
}

export default function AdminShell({ admin, flags, children }: ShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the mobile drawer whenever the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setDrawerOpen(false);
  }

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-0.5">
      {NAV.map(({ href, label, icon: Icon, exact }) => {
        const active = isActive(href, exact);
        const flag = href === "/admin/settings" && (flags.maintenance || flags.signupsClosed);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-[0.84375rem] font-medium transition-colors ${
              active ? "bg-ink-700 text-white shadow-sm" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            }`}
          >
            <Icon size={17} className={active ? "text-white" : "text-stone-400 group-hover:text-stone-600"} />
            <span className="flex-1">{label}</span>
            {href === "/admin/payments" && flags.paymentsToReview > 0 && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[0.6875rem] font-semibold tabular-nums ${
                  active ? "bg-white text-ink-800" : "bg-amber-500 text-white"
                }`}
                title={`${flags.paymentsToReview} payment(s) waiting for review`}
              >
                {flags.paymentsToReview}
              </span>
            )}
            {href === "/admin/affiliates" && flags.affiliateTodo > 0 && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[0.6875rem] font-semibold tabular-nums ${
                  active ? "bg-white text-ink-800" : "bg-amber-500 text-white"
                }`}
                title={`${flags.affiliateTodo} application(s) or payout request(s) waiting`}
              >
                {flags.affiliateTodo}
              </span>
            )}
            {flag && (
              <span
                className={`h-2 w-2 rounded-full ${active ? "bg-amber-300" : "bg-amber-500"}`}
                title={flags.maintenance ? "Maintenance mode is on" : "Sign-ups are closed"}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-1 border-t border-stone-200 pt-3">
      <a
        href="/dashboard"
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-[0.8125rem] text-stone-600 hover:bg-stone-100 hover:text-stone-900"
      >
        <ArrowLeft size={16} className="text-stone-400" />
        Back to the app
      </a>
      <div className="flex items-center gap-2.5 rounded-lg px-3 py-2">
        <Avatar name={admin.name} email={admin.email} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.78125rem] font-medium text-stone-900">{admin.name}</p>
          <p className="truncate text-[0.71875rem] text-stone-500">{admin.email}</p>
        </div>
        <ThemeToggle className="h-7 w-7 rounded-md" />
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        </form>
      </div>
    </div>
  );

  const brand = (
    <div className="flex items-center gap-2">
      <Logo href="/admin" size="sm" />
      <span className="rounded-md bg-ink-50 px-1.5 py-0.5 text-[0.65625rem] font-semibold uppercase tracking-wider text-ink-700 ring-1 ring-inset ring-ink-200">
        Admin
      </span>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-paper">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-stone-200 bg-white/70 px-3 py-4 lg:flex">
        <div className="px-2 pb-5">{brand}</div>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        {footer}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            className="absolute inset-0 bg-stone-900/30"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative flex h-full w-72 max-w-[85%] flex-col bg-white px-3 py-4 shadow-xl animate-fade-in">
            <div className="flex items-center justify-between px-2 pb-5">
              {brand}
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
            {footer}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-stone-200 bg-white/80 px-4 lg:hidden">
          {brand}
          <div className="flex items-center gap-1">
            <ThemeToggle className="h-9 w-9 rounded-md" />
            <button
              onClick={() => setDrawerOpen(true)}
              className="rounded-md p-2 text-stone-600 hover:bg-stone-100"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
            >
              <Menu size={20} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-8 lg:py-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
