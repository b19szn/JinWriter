import "server-only";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getAffiliateByUser, type AffiliateRow } from "./server";

/** For affiliate dashboard pages: anyone who isn't an active affiliate goes back to /affiliate. */
export async function requireActiveAffiliate(): Promise<AffiliateRow> {
  const user = await requireUser();
  const aff = await getAffiliateByUser(user.id);
  if (!aff || aff.status !== "active") redirect("/affiliate");
  return aff;
}
