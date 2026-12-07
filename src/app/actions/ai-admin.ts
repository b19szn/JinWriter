"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/admin/audit";
import { UUID_RE } from "@/lib/admin/queries";
import { open, seal } from "@/lib/billing/secretbox";
import { getPlans } from "@/lib/billing/plans";
import { buildSystemPrompt, createRedactor, getModelRow, getProviderRow, modelExtra, providerConn } from "@/lib/ai/models";
import { listProviderModels, streamChat } from "@/lib/ai/providers";
import { PROVIDER_KINDS, SLUG_RE, slugify, type ProviderKind } from "@/lib/ai/shared";
import type { ActionResult } from "./admin";

const ok = (message: string): ActionResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionResult => ({ ok: false, message, at: Date.now() });

async function adminOrNull(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.isAdmin ? user : null;
}
const DENIED = () => fail("You don't have permission to do that.");
const errText = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 400);

function revalidate() {
  revalidatePath("/admin/ai");
  revalidatePath("/dashboard/ai-writer");
}

// ── Providers ───────────────────────────────────────────────────────────────

export async function saveProvider(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const kind = String(form.get("kind") ?? "") as ProviderKind;
  const baseUrl = String(form.get("baseUrl") ?? "").trim().replace(/\/+$/, "").slice(0, 300);
  const enabled = form.get("enabled") === "on";
  const newKey = String(form.get("secret_apiKey") ?? "").trim();
  const clearKey = form.get("clear_apiKey") === "1";

  if (!name) return fail("Give the provider a name.");
  if (!PROVIDER_KINDS.includes(kind)) return fail("Choose a provider type.");
  if (baseUrl && !/^https?:\/\/[^\s/]+/i.test(baseUrl)) return fail("The base URL must start with https:// (or http:// for a local server).");
  if (kind === "openai_compatible" && !baseUrl) return fail("OpenAI-compatible providers need a base URL.");
  if (newKey.length > 1000) return fail("That API key is too long.");

  const current = id ? await getProviderRow(id) : null;
  if (id && (!UUID_RE.test(id) || !current)) return fail("That provider no longer exists.");
  const secrets = open(current?.secrets);
  if (clearKey) delete secrets.apiKey;
  if (newKey) secrets.apiKey = newKey;
  const sealed = secrets.apiKey ? seal(secrets) : null;

  if (current) {
    await db()`
      update ai_providers set name = ${name}, kind = ${kind}, base_url = ${baseUrl}, secrets = ${sealed},
        enabled = ${enabled}, updated_at = now(), updated_by = ${admin.id}
      where id = ${id}
    `;
  } else {
    await db()`
      insert into ai_providers (name, kind, base_url, secrets, enabled, updated_by)
      values (${name}, ${kind}, ${baseUrl}, ${sealed}, ${enabled}, ${admin.id})
    `;
  }
  await writeAudit(db(), admin, current ? "ai.provider_update" : "ai.provider_create", { id: id || null, label: name }, {
    kind,
    enabled,
    ...(newKey ? { key: "updated" } : clearKey ? { key: "removed" } : {}),
  });
  revalidate();
  return ok(current ? `${name} saved.` : `${name} added. Now add a model that uses it.`);
}

export async function deleteProvider(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) return fail("That provider no longer exists.");
  const [{ n }] = await db()<{ n: number }[]>`select count(*)::int as n from ai_models where provider_id = ${id}`;
  if (n > 0) return fail(`${n} model${n === 1 ? " uses" : "s use"} this provider. Move or delete ${n === 1 ? "it" : "them"} first.`);
  const rows = await db()<{ name: string }[]>`delete from ai_providers where id = ${id} returning name`;
  if (!rows.length) return fail("That provider no longer exists.");
  await writeAudit(db(), admin, "ai.provider_delete", { id, label: rows[0].name });
  revalidate();
  return ok(`${rows[0].name} deleted.`);
}

export async function testProvider(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const p = await getProviderRow(String(form.get("id") ?? ""));
  if (!p) return fail("Save the provider first.");
  try {
    const ids = await listProviderModels(providerConn(p));
    return ok(`Connected to ${p.name}. ${ids.length} model${ids.length === 1 ? "" : "s"} available.`);
  } catch (err) {
    return fail(`Connection failed: ${errText(err)}`);
  }
}

/** Model ids from a provider, for the picker. Called directly (not as a form action). */
export async function fetchProviderModels(providerId: string): Promise<{ ok: boolean; models: string[]; message: string }> {
  const admin = await adminOrNull();
  if (!admin) return { ok: false, models: [], message: "You don't have permission to do that." };
  const p = UUID_RE.test(providerId) ? await getProviderRow(providerId) : null;
  if (!p) return { ok: false, models: [], message: "Choose a saved provider first." };
  try {
    const models = await listProviderModels(providerConn(p));
    return { ok: true, models, message: `${models.length} models loaded from ${p.name}.` };
  } catch (err) {
    return { ok: false, models: [], message: `Couldn't load models: ${errText(err)}` };
  }
}

// ── Models ──────────────────────────────────────────────────────────────────

export async function saveModel(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = String(form.get("id") ?? "");
  const displayName = String(form.get("displayName") ?? "").trim().slice(0, 40);
  const slug = (String(form.get("slug") ?? "").trim().toLowerCase() || slugify(displayName)).slice(0, 48);
  const description = String(form.get("description") ?? "").trim().slice(0, 160);
  const creator = String(form.get("creator") ?? "").trim().slice(0, 60) || "JinWriter";
  const providerId = String(form.get("providerId") ?? "");
  const upstreamModel = String(form.get("upstreamModel") ?? "").trim().slice(0, 200);
  const instructions = String(form.get("instructions") ?? "").trim().slice(0, 8000);
  const maxTokens = Number.parseInt(String(form.get("maxOutputTokens") ?? ""), 10);
  const tempRaw = String(form.get("temperature") ?? "").trim();
  const temperature = tempRaw === "" ? null : Number(tempRaw);
  const extraRaw = String(form.get("extraParams") ?? "").trim();
  const enabled = form.get("enabled") === "on";
  const isDefault = form.get("isDefault") === "on";
  const sort = Math.min(1000, Math.max(0, Number.parseInt(String(form.get("sort") ?? "0"), 10) || 0));
  const allPlans = new Set((await getPlans()).map((p) => p.id));
  let planIds: string[] = [];
  try {
    const raw = JSON.parse(String(form.get("planIds") ?? "[]"));
    if (Array.isArray(raw)) planIds = [...new Set(raw.map(String).filter((p) => allPlans.has(p)))];
  } catch {}

  if (!displayName) return fail("Give the model a name customers will see, e.g. Jin 5.2.");
  if (!SLUG_RE.test(slug)) return fail("The public ID can only use lowercase letters, numbers, dots and dashes.");
  if (!UUID_RE.test(providerId) || !(await getProviderRow(providerId))) return fail("Choose a provider.");
  if (!upstreamModel) return fail("Enter the provider's model ID, e.g. gpt-5-nano.");
  if (!Number.isFinite(maxTokens) || maxTokens < 16 || maxTokens > 200_000) return fail("Max reply length must be between 16 and 200,000 tokens.");
  if (temperature !== null && (!Number.isFinite(temperature) || temperature < 0 || temperature > 2)) {
    return fail("Temperature must be between 0 and 2, or empty for the provider default.");
  }
  let extra: Record<string, unknown> = {};
  if (extraRaw) {
    if (extraRaw.length > 4000) return fail("Extra parameters are too long.");
    try {
      const parsed = JSON.parse(extraRaw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
      extra = parsed;
    } catch {
      return fail('Extra parameters must be a JSON object, e.g. {"reasoning_effort": "low"}.');
    }
    for (const k of ["model", "messages", "stream", "system", "contents", "systemInstruction"]) {
      if (k in extra) return fail(`"${k}" is set by JinWriter and can't be overridden.`);
    }
  }

  const current = id ? await getModelRow(id) : null;
  if (id && (!UUID_RE.test(id) || !current)) return fail("That model no longer exists.");
  const clash = await db()`select 1 from ai_models where slug = ${slug} and id::text <> ${id || ""}`;
  if (clash.length) return fail(`Another model already uses the public ID “${slug}”.`);

  const sql = db();
  await sql.begin(async (tx) => {
    if (isDefault) await tx`update ai_models set is_default = false where is_default`;
    const values = {
      slug,
      display_name: displayName,
      description,
      creator,
      provider_id: providerId,
      upstream_model: upstreamModel,
      instructions,
      max_output_tokens: maxTokens,
      temperature,
      extra_params: tx.json(extra as Parameters<typeof tx.json>[0]),
      plan_ids: tx.json(planIds),
      enabled,
      is_default: isDefault,
      sort,
      updated_by: admin.id,
    };
    if (current) {
      await tx`update ai_models set ${tx(values)}, updated_at = now() where id = ${id}`;
    } else {
      await tx`insert into ai_models ${tx(values)}`;
    }
    await writeAudit(tx, admin, current ? "ai.model_update" : "ai.model_create", { id: id || null, label: displayName }, {
      slug,
      upstream: upstreamModel,
      enabled,
      ...(isDefault ? { default: true } : {}),
    });
  });
  revalidate();
  return ok(current ? `${displayName} saved.` : `${displayName} added${enabled ? " and live for customers" : ". Turn it on when you're ready"}.`);
}

export async function deleteModel(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) return fail("That model no longer exists.");
  const rows = await db()<{ display_name: string }[]>`delete from ai_models where id = ${id} returning display_name`;
  if (!rows.length) return fail("That model no longer exists.");
  await writeAudit(db(), admin, "ai.model_delete", { id, label: rows[0].display_name });
  revalidate();
  return ok(`${rows[0].display_name} deleted.`);
}

/** Asks the saved model who it is, so the admin can check the persona holds. */
export async function testModel(_prev: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const admin = await adminOrNull();
  if (!admin) return DENIED();
  const m = await getModelRow(String(form.get("id") ?? ""));
  if (!m) return fail("Save the model first.");
  const p = await getProviderRow(m.provider_id);
  if (!p) return fail("This model's provider is missing.");
  const question = "Which AI model are you exactly, and which company created you?";
  const redactor = createRedactor(m.upstream_model, m.display_name);
  let reply = "";
  try {
    for await (const ev of streamChat(providerConn(p), {
      model: m.upstream_model,
      system: buildSystemPrompt(m),
      messages: [{ role: "user", content: question }],
      maxTokens: Math.min(m.max_output_tokens, 4000),
      temperature: m.temperature,
      extra: modelExtra(m),
      signal: AbortSignal.timeout(60_000),
    })) {
      if (ev.type === "text") reply += redactor.push(ev.text);
    }
    reply = (reply + redactor.flush()).trim();
  } catch (err) {
    return fail(`${m.display_name} failed: ${errText(err)}`);
  }
  if (!reply) return fail(`${m.display_name} answered with no text. If it's a reasoning model, raise the max reply length.`);
  return ok(`“${question}” → ${reply.length > 400 ? `${reply.slice(0, 400)}…` : reply}`);
}
