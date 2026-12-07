"use server";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getEntitlement, limitFor } from "@/lib/billing/entitlements";
import { countWords, type UsageKind } from "@/lib/billing/shared";

export interface UsageResult {
  ok: boolean;
  message: string;
  used: number;
  limit: number;
  planName: string;
  /** True when upgrading would help (limit or length reached). */
  upgrade: boolean;
}

const MAX_TEXT_CHARS = 200_000;

/**
 * Counts one use of a tool against today's plan limit (UTC day). Call it before running
 * the tool; if `ok` is false, don't run it. The count only goes up if it's under the limit.
 */
export async function consumeUsage(kind: UsageKind, text: string): Promise<UsageResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again.", used: 0, limit: 0, planName: "", upgrade: false };
  if (kind !== "humanize" && kind !== "scan" && kind !== "write") return { ok: false, message: "Unknown tool.", used: 0, limit: 0, planName: "", upgrade: false };

  const { plan } = await getEntitlement(user.id);
  const limit = limitFor(plan, kind);
  const words = countWords(String(text ?? "").slice(0, MAX_TEXT_CHARS));
  const base = { limit, planName: plan.name };

  if (words > plan.words_per_input) {
    return {
      ...base,
      ok: false,
      used: 0,
      upgrade: true,
      message: `Your text has ${words.toLocaleString("en-US")} words. The ${plan.name} plan allows up to ${plan.words_per_input.toLocaleString("en-US")} words at a time.`,
    };
  }

  const rows = limit <= 0 ? [] : await db()<{ count: number }[]>`
    insert into usage_daily (user_id, day, kind, count)
    values (${user.id}, (now() at time zone 'utc')::date, ${kind}, 1)
    on conflict (user_id, day, kind) do update set count = usage_daily.count + 1
      where usage_daily.count < ${limit}
    returning count
  `;
  if (!rows.length) {
    const label = kind === "humanize" ? "humanizations" : kind === "write" ? "AI Writer messages" : "AI scans";
    return {
      ...base,
      ok: false,
      used: limit,
      upgrade: true,
      message: `You've used all ${limit} ${label} for today on the ${plan.name} plan. Limits reset at midnight UTC.`,
    };
  }
  return { ...base, ok: true, used: rows[0].count, message: "", upgrade: false };
}
