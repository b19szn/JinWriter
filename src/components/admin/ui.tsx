import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatDateTime, formatRelative, initials } from "@/lib/admin/format";

// Small, server-safe building blocks for the admin panel (Ink & Paper style).

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] sm:text-[2rem] font-medium leading-tight text-stone-900">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[0.875rem] text-stone-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  description,
  action,
  children,
  className = "",
  padded = true,
}: {
  title?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={`rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">{title}</h2>}
            {description && <p className="mt-0.5 text-[0.78125rem] text-stone-500">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

const STAT_ACCENTS = {
  ink: "bg-ink-50 text-ink-700",
  emerald: "bg-emerald-50 text-emerald-700",
  violet: "bg-violet-50 text-violet-700",
  amber: "bg-amber-50 text-amber-700",
  rose: "bg-rose-50 text-rose-700",
  sky: "bg-sky-50 text-sky-700",
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = "ink",
  hint,
  href,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  accent?: keyof typeof STAT_ACCENTS;
  hint?: React.ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-[0.78125rem] font-medium text-stone-500">{label}</p>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${STAT_ACCENTS[accent]}`}>
          <Icon size={16} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-heading text-[1.875rem] font-medium leading-none tabular-nums text-stone-900">{value}</p>
      {hint && <div className="mt-2.5 text-[0.78125rem] text-stone-500">{hint}</div>}
    </>
  );
  const cls =
    "block rounded-xl border border-stone-200 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition";
  return href ? (
    <Link href={href} className={`${cls} hover:border-ink-300 hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

const BADGE_TONES = {
  neutral: "bg-stone-100 text-stone-700 ring-stone-200",
  ink: "bg-ink-50 text-ink-700 ring-ink-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
} as const;
export type BadgeTone = keyof typeof BADGE_TONES;

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.71875rem] font-medium ring-1 ring-inset ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

/** Status badges for a user. Text always says the state, so color is never the only signal. */
export function UserBadges({
  user,
}: {
  user: { is_admin: boolean; suspended_at: Date | null; locked_until: Date | null };
}) {
  const locked = user.locked_until && new Date(user.locked_until) > new Date();
  return (
    <span className="flex flex-wrap gap-1">
      {user.is_admin && <Badge tone="ink">Admin</Badge>}
      {user.suspended_at && <Badge tone="red">Suspended</Badge>}
      {locked && <Badge tone="amber">Locked</Badge>}
      {!user.is_admin && !user.suspended_at && !locked && <Badge tone="green">Active</Badge>}
    </span>
  );
}

export function Avatar({ name, email, size = "md" }: { name: string; email: string; size?: "sm" | "md" | "lg" }) {
  const dim = { sm: "h-7 w-7 text-[0.65625rem]", md: "h-9 w-9 text-[0.75rem]", lg: "h-14 w-14 text-[1.125rem]" }[size];
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-ink-100 font-semibold text-ink-800 ${dim}`}
      aria-hidden="true"
    >
      {initials(name, email)}
    </span>
  );
}

/** Relative time with the exact UTC time on hover. */
export function Time({ value, fallback = "Never" }: { value: Date | string | null; fallback?: string }) {
  if (!value) return <span className="text-stone-400">{fallback}</span>;
  const d = new Date(value);
  return (
    <time dateTime={d.toISOString()} title={formatDateTime(d)}>
      {formatRelative(d)}
    </time>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
        <Icon size={20} aria-hidden="true" />
      </span>
      <p className="mt-4 text-[0.90625rem] font-medium text-stone-900">{title}</p>
      {children && <div className="mt-1 max-w-sm text-[0.8125rem] text-stone-500">{children}</div>}
    </div>
  );
}

/** Prev/next pagination that keeps the other query parameters. */
export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn =
    "inline-flex h-8 items-center gap-1 rounded-md border border-stone-200 bg-white px-2.5 text-[0.78125rem] font-medium text-stone-700 hover:bg-stone-50";
  const off = "pointer-events-none opacity-40";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 px-5 py-3 text-[0.78125rem] text-stone-500">
      <span className="tabular-nums">
        {from}–{to} of {total}
      </span>
      <span className="flex gap-2">
        <Link href={href(page - 1)} className={`${btn} ${page <= 1 ? off : ""}`} aria-disabled={page <= 1}>
          <ChevronLeft size={14} /> Prev
        </Link>
        <Link href={href(page + 1)} className={`${btn} ${page >= pages ? off : ""}`} aria-disabled={page >= pages}>
          Next <ChevronRight size={14} />
        </Link>
      </span>
    </nav>
  );
}

/** Read a single string from Next's searchParams. */
export const param = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Parse ?page= safely. */
export const pageParam = (v: string | string[] | undefined) => {
  const n = Number.parseInt(param(v), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000) : 1;
};
