// Affiliate types and helpers that are safe to import from client components.

export type AffiliateStatus = "pending" | "active" | "suspended" | "rejected";
export const AFFILIATE_STATUSES: AffiliateStatus[] = ["pending", "active", "suspended", "rejected"];
export const AFFILIATE_STATUS_LABELS: Record<AffiliateStatus, string> = {
  pending: "Applied",
  active: "Active",
  suspended: "Suspended",
  rejected: "Rejected",
};

export type CommissionType = "percent" | "fixed";
export type RecurringMode = "once" | "months" | "lifetime";
export type CommissionStatus = "pending" | "approved" | "paid" | "rejected";
export type PayoutStatus = "requested" | "paid" | "rejected";

export const COMMISSION_STATUS_LABELS: Record<CommissionStatus, string> = {
  pending: "On hold",
  approved: "Ready",
  paid: "Paid",
  rejected: "Rejected",
};

/** Percent with up to two decimals, e.g. 0.5 → "50%". */
export const pct = (ratio: number) => `${trimNum(Math.round(ratio * 10_000) / 100)}%`;
export const PAYOUT_STATUS_LABELS: Record<PayoutStatus, string> = {
  requested: "Requested",
  paid: "Paid",
  rejected: "Rejected",
};

/** How an affiliate earns. Stored on the program (defaults) and optionally per affiliate. */
export interface CommissionTerms {
  type: CommissionType;
  /** Basis points for percent (2000 = 20%), cents for fixed. */
  value: number;
  recurring: RecurringMode;
  /** For "months": payments within this many months of the customer signing up earn commission. */
  months: number;
}

export interface ProgramSettings {
  /** When off, links still redirect but nothing new is tracked or earned. */
  enabled: boolean;
  /** Signed-in users can apply from the dashboard; an admin approves them. */
  applicationsOpen: boolean;
  terms: CommissionTerms;
  /** How long the referral cookie lasts after a click. */
  cookieDays: number;
  /** Days a commission stays on hold (for refunds and chargebacks) before it can be paid. */
  holdDays: number;
  /** Move commissions to "Ready" automatically when the hold ends. Off = an admin approves each one. */
  autoApprove: boolean;
  minPayoutCents: number;
  /** Ways an affiliate can ask to be paid. */
  payoutMethods: string[];
  /** Shown to affiliates and applicants. */
  termsText: string;
}

export const DEFAULT_PROGRAM: ProgramSettings = {
  enabled: true,
  applicationsOpen: false,
  // 50/50 revenue split: the affiliate keeps half of every payment their customers make.
  terms: { type: "percent", value: 5000, recurring: "lifetime", months: 12 },
  cookieDays: 30,
  holdDays: 30,
  autoApprove: true,
  minPayoutCents: 5000,
  payoutMethods: ["PayPal", "Bank transfer", "USDT (TRC20)"],
  termsText:
    "You earn 50% of every payment made by customers who sign up through your links, for as long as they stay subscribed. Share your links anywhere your audience is. Don't bid on JinWriter brand keywords, send spam, or refer yourself. Refunded or charged-back sales don't earn commission. Commissions are held for the hold period in case of refunds, then paid on request once you reach the minimum.",
};

export const CODE_RE = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

export const toCode = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
/** Always shows cents, e.g. $12.50 or -$3.00. */
export const money = (cents: number) => usd.format(cents / 100);

export function termsLabel(t: CommissionTerms): string {
  const rate = rateLabel(t);
  const pct = t.type === "percent";
  if (t.recurring === "once") return `${rate} ${pct ? "of" : "for"} each customer's first payment`;
  const every = `${rate} ${pct ? "of every payment" : "per payment"}`;
  if (t.recurring === "months") return `${every} for ${t.months} month${t.months === 1 ? "" : "s"}`;
  return `${every}, for life`;
}

export const rateLabel = (t: CommissionTerms) => (t.type === "percent" ? `${trimNum(t.value / 100)}%` : money(t.value));

const trimNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, ""));

/** j•••@gmail.com: enough for an affiliate to recognise a referral without exposing the address. */
export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "•••";
  return `${user.slice(0, 1)}•••@${domain}`;
}

/** Paths an affiliate can send people to. */
export const DESTINATIONS: { path: string; label: string }[] = [
  { path: "/", label: "Home page" },
  { path: "/#pricing", label: "Pricing" },
  { path: "/sign-up", label: "Sign-up page" },
];

/** Only same-site paths, so links can't be used to redirect people elsewhere. */
export const safePath = (p: string) =>
  p.startsWith("/") && !p.startsWith("//") && !p.startsWith("/\\") && !/[\s<>"]/.test(p) && p.length <= 200 ? p : "/";
