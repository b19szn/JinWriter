import Link from "next/link";
import type { AffiliateStatus, CommissionStatus, PayoutStatus } from "@/lib/affiliate/shared";
import type { BadgeTone } from "./ui";

export const STATUS_TONE: Record<AffiliateStatus, BadgeTone> = { pending: "amber", active: "green", suspended: "red", rejected: "neutral" };
export const COMMISSION_TONE: Record<CommissionStatus, BadgeTone> = { pending: "amber", approved: "ink", paid: "green", rejected: "neutral" };
export const PAYOUT_TONE: Record<PayoutStatus, BadgeTone> = { requested: "amber", paid: "green", rejected: "red" };

const TABS = [
  { href: "/admin/affiliates", label: "Affiliates", key: "list" },
  { href: "/admin/affiliates/payouts", label: "Payouts", key: "payouts" },
  { href: "/admin/affiliates/settings", label: "Program settings", key: "settings" },
] as const;

export default function AffiliateTabs({ active, counts }: { active: (typeof TABS)[number]["key"]; counts?: { payouts?: number } }) {
  return (
    <nav aria-label="Affiliate sections" className="flex gap-1 border-b border-stone-200">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-[0.84375rem] ${
            active === t.key ? "border-ink-700 font-medium text-stone-900" : "border-transparent text-stone-500 hover:text-stone-900"
          }`}
        >
          {t.label}
          {t.key === "payouts" && !!counts?.payouts && (
            <span className="rounded-full bg-amber-500 px-1.5 text-[0.6875rem] font-semibold text-white">{counts.payouts}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
