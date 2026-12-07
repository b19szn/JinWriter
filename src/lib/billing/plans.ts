import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { FALLBACK_FREE_PLAN, type Plan } from "./shared";

type PlanRow = Omit<Plan, "features"> & { features: unknown };

const toPlan = (r: PlanRow): Plan => ({
  ...r,
  features: Array.isArray(r.features) ? r.features.filter((f): f is string => typeof f === "string") : [],
});

/** All plans in display order (including inactive ones; filter with `.active` where needed). */
export const getPlans = cache(async (): Promise<Plan[]> => {
  try {
    const rows = await db()<PlanRow[]>`
      select id, name, description, price_month_cents, price_year_cents, humanize_per_day, scans_per_day, writes_per_day,
             words_per_input, features, highlighted, active, sort
      from plans order by sort, price_month_cents
    `;
    return rows.map(toPlan);
  } catch (err) {
    console.error("[billing] Could not read plans", err);
    return [FALLBACK_FREE_PLAN];
  }
});

export async function getPlan(id: string): Promise<Plan | null> {
  return (await getPlans()).find((p) => p.id === id) ?? null;
}
