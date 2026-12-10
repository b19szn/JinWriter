"use client";

import { Moon, Sun } from "lucide-react";

/**
 * Switches between light and dark mode and remembers the choice. Until the user picks one,
 * the theme follows the system setting (see the inline script in app/layout.tsx).
 * Both icons are rendered and CSS shows the right one, so server and client markup match.
 */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    // Switch instantly: without this, elements with colour transitions fade one by one.
    root.classList.add("theme-switching");
    root.setAttribute("data-theme", next);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage blocked (private mode): the switch still works for this page.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark mode"
      title="Light or dark mode"
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 ${className}`}
    >
      <Moon size={16} className="theme-icon-moon" aria-hidden="true" />
      <Sun size={16} className="theme-icon-sun" aria-hidden="true" />
    </button>
  );
}
