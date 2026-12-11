"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/admin/audit";
import { UUID_RE } from "@/lib/admin/queries";
import { HUMANIZER_KEY, getHumanizerConfig, parseModels } from "@/lib/humanizer/config";
import { humanize } from "@/lib/humanizer/engine";
import type { ActionResult } from "./admin";

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

export async function saveHumanizer(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return fail("You don't have permission to do that.");
  let submitted: unknown;
  try {
    submitted = JSON.parse(String(form.get("models") ?? "[]"));
  } catch {
    return fail("Those settings couldn't be read. Reload the page and try again.");
  }
  const models = parseModels(submitted);
  if (!models) return fail("Add at least one humanizer model with a name.");
  if (!models.some((m) => m.enabled)) return fail("Turn on at least one humanizer model, or users can't humanize anything.");
  if (!models.some((m) => m.enabled && !m.paidOnly)) return fail("Keep at least one model open to Free users, or they can't humanize anything.");
  const ids = [...new Set(models.map((m) => m.model).filter((m) => m !== "auto"))];
  if (ids.some((id) => !UUID_RE.test(id))) return fail("Choose an AI model for every humanizer model.");
  if (ids.length) {
    const rows = await db()<{ id: string }[]>`select id from ai_models where id = any(${ids})`;
    if (rows.length !== ids.length) return fail("One of the chosen AI models no longer exists. Pick another.");
  }
  await db()`
    insert into site_settings (key, value, updated_by) values (${HUMANIZER_KEY}, ${db().json({ models } as unknown as Parameters<ReturnType<typeof db>["json"]>[0])}, ${admin.id})
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by
  `;
  await writeAudit(db(), admin, "ai.humanizer_update", { label: "AI Humanizer" }, { models: models.map((m) => `${m.name}: ${m.model}${m.paidOnly ? " (paid)" : ""}${m.enabled ? "" : " (off)"}`).join(", ") });
  revalidatePath("/admin/ai");
  return ok("AI Humanizer settings saved.");
}

const SAMPLE = `Furthermore, the findings underscore the pivotal role of sleep quality in academic performance. Students who reported fewer than 6 hours of sleep scored 14% lower on average (Smith et al., 2021), and it is important to note that this effect remained significant after controlling for study time (p < .01). Ultimately, these results highlight the need for comprehensive interventions that foster healthier sleep habits among university students.`;

/** Humanizes a known AI-written academic paragraph with one saved humanizer model and shows the result. */
export async function testHumanizer(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return fail("You don't have permission to do that.");
  const choice = (await getHumanizerConfig()).models.find((m) => m.id === form.get("id"));
  if (!choice) return fail("Save this model first, then test it.");
  try {
    const r = await humanize(
      SAMPLE, "academic", 6, { model: choice.model, label: choice.name, thorough: choice.thorough },
      admin.id, () => {}, AbortSignal.timeout(120_000)
    );
    if (r.kept) return fail(`The model's rewrite failed the meaning checks, so the text was kept. Try a more capable model. (AI estimate ${r.before}% → ${r.after}%)`);
    const preview = r.text.length > 420 ? `${r.text.slice(0, 420)}…` : r.text;
    return ok(`${choice.name}: AI estimate ${r.before}% → ${r.after}%. Result: ${preview}`);
  } catch (err) {
    return fail(`Test failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
