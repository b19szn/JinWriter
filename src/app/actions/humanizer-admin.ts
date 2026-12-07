"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/admin/audit";
import { UUID_RE } from "@/lib/admin/queries";
import { HUMANIZER_KEY } from "@/lib/humanizer/config";
import { humanize } from "@/lib/humanizer/engine";
import type { ActionResult } from "./admin";

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

export async function saveHumanizer(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return fail("You don't have permission to do that.");
  const model = String(form.get("model") ?? "auto");
  if (model !== "auto") {
    if (!UUID_RE.test(model)) return fail("Choose a model.");
    const rows = await db()`select 1 from ai_models where id = ${model}`;
    if (!rows.length) return fail("That model no longer exists.");
  }
  await db()`
    insert into site_settings (key, value, updated_by) values (${HUMANIZER_KEY}, ${db().json({ model })}, ${admin.id})
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by
  `;
  await writeAudit(db(), admin, "ai.humanizer_update", { label: "AI Humanizer" }, { model });
  revalidatePath("/admin/ai");
  return ok("AI Humanizer settings saved.");
}

const SAMPLE = `Furthermore, the findings underscore the pivotal role of sleep quality in academic performance. Students who reported fewer than 6 hours of sleep scored 14% lower on average (Smith et al., 2021), and it is important to note that this effect remained significant after controlling for study time (p < .01). Ultimately, these results highlight the need for comprehensive interventions that foster healthier sleep habits among university students.`;

/** Humanizes a known AI-written academic paragraph and shows the result. */
export async function testHumanizer(): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return fail("You don't have permission to do that.");
  try {
    const r = await humanize(SAMPLE, "academic", "balanced", admin.id, () => {}, AbortSignal.timeout(120_000));
    if (r.kept) return fail(`The model's rewrite failed the meaning checks, so the text was kept. Try a more capable model. (AI estimate ${r.before}% → ${r.after}%)`);
    const preview = r.text.length > 420 ? `${r.text.slice(0, 420)}…` : r.text;
    return ok(`AI estimate ${r.before}% → ${r.after}%. Result: ${preview}`);
  } catch (err) {
    return fail(`Test failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
