// Billing types and helpers that are safe to import from client components.

export type BillingInterval = "month" | "year";
export const INTERVALS: BillingInterval[] = ["month", "year"];

export type ProviderId = "stripe" | "paddle" | "cryptomus" | "crypto" | "manual";
export const PROVIDERS: ProviderId[] = ["stripe", "paddle", "cryptomus", "crypto", "manual"];

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  stripe: "Stripe",
  paddle: "Paddle",
  cryptomus: "Cryptomus",
  crypto: "USDT / USDC (direct)",
  manual: "Manual",
};

export type PaymentStatus = "pending" | "review" | "paid" | "failed" | "expired" | "canceled";
export const PAYMENT_STATUSES: PaymentStatus[] = ["pending", "review", "paid", "failed", "expired", "canceled"];

export const STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Waiting for payment",
  review: "Awaiting review",
  paid: "Paid",
  failed: "Failed",
  expired: "Expired",
  canceled: "Canceled",
};

export type UsageKind = "humanize" | "scan" | "write";

export interface Plan {
  id: string;
  name: string;
  description: string;
  price_month_cents: number;
  price_year_cents: number | null;
  humanize_per_day: number;
  scans_per_day: number;
  writes_per_day: number;
  words_per_input: number;
  features: string[];
  highlighted: boolean;
  active: boolean;
  sort: number;
}

/** Plan the app falls back to if the database can't be read. Matches db/schema.sql. */
export const FALLBACK_FREE_PLAN: Plan = {
  id: "free",
  name: "Free",
  description: "Get started with limited daily usage",
  price_month_cents: 0,
  price_year_cents: null,
  humanize_per_day: 10,
  scans_per_day: 10,
  writes_per_day: 20,
  words_per_input: 1000,
  features: ["V2 Detector", "Deep Scan"],
  highlighted: false,
  active: true,
  sort: 0,
};

export const planPrice = (plan: Plan, interval: BillingInterval) =>
  interval === "year" ? plan.price_year_cents : plan.price_month_cents;

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** $20 or $19.50: whole dollars drop the cents. */
export const formatUsd = (cents: number) => (cents % 100 === 0 ? usdWhole : usd).format(cents / 100);

export const intervalLabel = (i: BillingInterval) => (i === "year" ? "year" : "month");

/** The words in a text, counted the same way on the client and the server. */
export const countWords = (text: string) => {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
};

/** Bullet list for a plan: its limits first, then the admin-defined features. */
export function planBullets(p: Plan): string[] {
  const n = (v: number) => v.toLocaleString("en-US");
  return [
    `${n(p.humanize_per_day)} humanizations/day`,
    `${n(p.scans_per_day)} AI scans/day`,
    `${n(p.writes_per_day)} AI Writer messages/day`,
    `${n(p.words_per_input)} words per input`,
    ...p.features,
  ];
}

/** "Tron (TRC20)", but just "Polygon" when the standard only repeats the name. */
export const networkLabel = (name: string, standard: string) =>
  !standard || name.toLowerCase().includes(standard.toLowerCase()) ? name : `${name} (${standard})`;
