import Link from "next/link";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/theme/ThemeToggle";

interface AuthShellProps {
  title: string;
  subtitle: string;
  switchText: string;
  switchLabel: string;
  switchHref: string;
  children: React.ReactNode;
}

/** Shared frame for the sign-in and sign-up pages: brand bar, heading, and the form. */
export default function AuthShell({
  title,
  subtitle,
  switchText,
  switchLabel,
  switchHref,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <Logo href="/" />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <p className="text-[0.8125rem] text-stone-500">
            <span className="hidden sm:inline">{switchText} </span>
            <Link href={switchHref} className="font-medium text-ink-700 hover:text-ink-800">
              {switchLabel}
            </Link>
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-5 pt-8 pb-16 sm:pt-12">
        <h1 className="text-center text-[1.75rem] sm:text-[2rem] font-medium text-stone-900 leading-tight">
          {title}
        </h1>
        <p className="mt-2 mb-8 text-center text-[0.90625rem] text-stone-500">{subtitle}</p>
        {children}
        <p className="mt-6 text-center text-[0.84375rem] text-stone-500">
          {switchText}{" "}
          <Link href={switchHref} className="font-medium text-ink-700 hover:text-ink-800">
            {switchLabel}
          </Link>
        </p>
      </main>
    </div>
  );
}
