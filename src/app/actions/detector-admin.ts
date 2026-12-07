"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/admin/audit";
import { UUID_RE } from "@/lib/admin/queries";
import { open, seal } from "@/lib/billing/secretbox";
import { DETECTOR_KEY, getDetectorConfig } from "@/lib/detector/config";
import { detect } from "@/lib/detector/engine";
import { EXTERNAL_KINDS, EXTERNAL_META, type ExternalKind } from "@/lib/detector/shared";
import type { ActionResult } from "./admin";

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

export async function saveDetector(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return fail("You don't have permission to do that.");

  const judge = String(form.get("judge") ?? "auto");
  const externalKind = String(form.get("externalKind") ?? "none") as ExternalKind;
  const newKey = String(form.get("secret_apiKey") ?? "").trim();
  const clearKey = form.get("clear_apiKey") === "1";

  if (judge !== "auto" && judge !== "off" && !UUID_RE.test(judge)) return fail("Choose a judge model.");
  if (judge !== "auto" && judge !== "off") {
    const rows = await db()`select 1 from ai_models where id = ${judge}`;
    if (!rows.length) return fail("That model no longer exists.");
  }
  if (!EXTERNAL_KINDS.includes(externalKind)) return fail("Choose a reference classifier.");
  if (newKey.length > 1000) return fail("That API key is too long.");

  const current = await getDetectorConfig();
  const secrets = open(current.externalSecrets);
  if (clearKey || externalKind !== current.externalKind) delete secrets.apiKey;
  if (newKey) secrets.apiKey = newKey;
  if (externalKind !== "none" && !secrets.apiKey) return fail(`Add your ${EXTERNAL_META[externalKind].title} key.`);

  const value = { judge, externalKind, externalSecrets: secrets.apiKey ? seal(secrets) : null };
  await db()`
    insert into site_settings (key, value, updated_by) values (${DETECTOR_KEY}, ${db().json(value)}, ${admin.id})
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by
  `;
  await writeAudit(db(), admin, "ai.detector_update", { label: "AI Detector" }, {
    judge,
    externalKind,
    ...(newKey ? { key: "updated" } : clearKey ? { key: "removed" } : {}),
  });
  revalidatePath("/admin/ai");
  return ok("AI Detector settings saved.");
}

const SAMPLE = `In today's fast-paced digital landscape, effective communication plays a crucial role in organizational success. By leveraging modern collaboration tools, teams can streamline workflows, foster transparency, and enhance productivity. Furthermore, it is important to note that clear communication not only reduces misunderstandings but also builds trust among team members. Ultimately, organizations that prioritize communication are better positioned to navigate challenges and achieve their strategic goals. Additionally, regular feedback loops empower employees to grow, adapt, and contribute meaningfully to a shared vision.`;

/** Scans a known AI-written paragraph with every configured engine and reports each one. */
export async function testDetector(): Promise<ActionResult> {
  const admin = await getCurrentUser();
  if (!admin?.isAdmin) return fail("You don't have permission to do that.");
  try {
    const r = await detect(SAMPLE, admin.id, AbortSignal.timeout(90_000));
    const engines = r.engines.map((e) => `${e.label}: ${e.ai === null ? (e.status === "error" ? "FAILED (see server log)" : e.note) : `${e.ai}% AI`}`).join(" · ");
    const failed = r.engines.some((e) => e.status === "error");
    return (failed ? fail : ok)(`Sample AI paragraph scored ${r.ai}% AI. ${engines}`);
  } catch (err) {
    return fail(`Test failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
