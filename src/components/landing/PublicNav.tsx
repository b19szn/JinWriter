"use client";

import Link from "next/link";
import { useSignedIn } from "@/lib/auth/useSignedIn";
import { Menu, X, LayoutDashboard } from "lucide-react";
import { useState } from "react";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/theme/ThemeToggle";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Comparison", href: "#comparison" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

export default function PublicNav() {
  const signedIn = useSignedIn();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 lg:px-10">
          <Logo href="/" />

          {/* Center links: a floating pill group */}
          <nav className="hidden lg:flex items-center gap-1 rounded-full border border-stone-200 bg-white/70 p-1 text-[0.84375rem] font-medium text-stone-600">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-full px-4 py-1.5 hover:bg-stone-100 hover:text-stone-900 transition-colors"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle className="h-9 w-9" />
            {signedIn && (<>
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 px-3 py-2 text-[0.84375rem] font-medium text-stone-600 hover:text-stone-900 transition-colors"
              >
                <LayoutDashboard size={14} />
                <span>Dashboard</span>
              </Link>
            </>)}
            {!signedIn && (<>
              <Link
                href="/sign-in"
                className="px-3 py-2 text-[0.84375rem] font-medium text-stone-600 hover:text-stone-900 transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-full bg-ink-700 hover:bg-ink-800 px-5 py-2 text-[0.84375rem] font-semibold text-white transition-colors"
              >
                Get Started
              </Link>
            </>)}
          </div>

          <div className="md:hidden flex items-center gap-1">
            <ThemeToggle className="h-9 w-9" />
            <button
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-600 hover:bg-stone-100"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        <div className="h-px bg-gradient-to-r from-transparent via-stone-300 to-transparent" />
      </header>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 top-[69px] z-40 bg-paper p-6 animate-fade-in">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="font-heading text-[1.375rem] text-stone-800 hover:text-ink-700 py-2 border-b border-stone-200"
                onClick={() => setMobileOpen(false)}
              >
                {l.label}
              </a>
            ))}
            {signedIn && (<>
              <Link
                href="/dashboard"
                className="mt-4 flex items-center justify-center gap-2 rounded-full border border-stone-300 px-4 py-3 text-[0.9375rem] font-medium text-stone-900"
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard size={16} />
                Open Dashboard
              </Link>
            </>)}
            {!signedIn && (<>
              <Link
                href="/sign-in"
                className="text-[0.9375rem] font-medium text-stone-700 hover:text-stone-900 py-2 text-center"
                onClick={() => setMobileOpen(false)}
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-full bg-ink-700 hover:bg-ink-800 px-4 py-3 text-center text-[0.9375rem] font-semibold text-white"
                onClick={() => setMobileOpen(false)}
              >
                Get Started
              </Link>
            </>)}
          </div>
        </div>
      )}
    </>
  );
}
