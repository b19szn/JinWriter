"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, FlaskConical, PenLine, Plus, Trash2 } from "lucide-react";
import { saveHumanizer, testHumanizer } from "@/app/actions/humanizer-admin";
import type { ModelAdminView } from "@/lib/ai/shared";
import type { HumanizerModel } from "@/lib/humanizer/config";
import { ActionButton, AdminForm, SubmitButton, buttonClass, inputClass } from "./actions-ui";
import { Field, Toggle } from "./GatewaySettings";
import { Badge } from "./ui";

const MAX_MODELS = 4;

const newId = (taken: string[]) => {
  for (let n = 1; ; n++) if (!taken.includes(`model-${n}`)) return `model-${n}`;
};

/**
 * The humanizer models users pick from (e.g. "Jin 5.2 Mini" and "Jin 5.2 Pro"): a white-labelled
 * name for each, and which of the admin's AI models does the rewriting behind it.
 */
export default function HumanizerSettings({ models: saved, aiModels }: { models: HumanizerModel[]; aiModels: ModelAdminView[] }) {
  const [models, setModels] = useState(saved);
  const defaultAi = aiModels.find((m) => m.enabled && m.isDefault) ?? aiModels.find((m) => m.enabled);
  const exists = (id: string) => id === "auto" ? Boolean(defaultAi) : aiModels.some((m) => m.id === id);
  const live = models.filter((m) => m.enabled);
  const ready = live.length > 0 && live.every((m) => exists(m.model)) && live.some((m) => !m.paidOnly);
  const sameBacking = live.length > 1 && new Set(live.map((m) => (m.model === "auto" ? defaultAi?.id : m.model))).size === 1;

  const update = (i: number, patch: Partial<HumanizerModel>) => setModels((ms) => ms.map((m, k) => (k === i ? { ...m, ...patch } : m)));
  const move = (i: number, by: number) =>
    setModels((ms) => {
      const next = [...ms];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });
  const add = () =>
    setModels((ms) => [
      ...ms,
      { id: newId(ms.map((m) => m.id)), name: "", tagline: "", model: "auto", paidOnly: false, thorough: false, enabled: true },
    ]);

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <AdminForm action={saveHumanizer} fields={{ models: JSON.stringify(models) }}>
        <div className="flex flex-wrap items-start gap-3 border-b border-stone-100 p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-50 text-ink-700">
            <PenLine size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal text-stone-900">AI Humanizer</h2>
              <Badge tone={ready ? "green" : "amber"}>{ready ? "Ready" : "Needs setup"}</Badge>
            </div>
            <p className="mt-0.5 text-[0.8125rem] text-stone-500">
              The models users choose from in the Humanizer. Users only see the name and description you give each one, never the AI model behind it.
              Citations, quotes, numbers and statistics are locked and checked after every rewrite.
            </p>
          </div>
        </div>

        <div className="space-y-3 p-5">
          {models.map((m, i) => {
            const missing = !exists(m.model);
            return (
              <div key={m.id} className={`rounded-lg border p-4 ${m.enabled ? "border-stone-200" : "border-dashed border-stone-200 bg-stone-50/60"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[0.71875rem] font-medium uppercase tracking-wider text-stone-400">Model {i + 1}</span>
                    {i === 0 && <Badge tone="neutral">Shown first</Badge>}
                    {!m.enabled && <Badge tone="neutral">Hidden</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className={buttonClass("ghost", "sm")} aria-label={`Move ${m.name || "model"} up`}>
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === models.length - 1} className={buttonClass("ghost", "sm")} aria-label={`Move ${m.name || "model"} down`}>
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setModels((ms) => ms.filter((_, k) => k !== i))}
                      disabled={models.length === 1}
                      className={buttonClass("ghost", "sm")}
                      aria-label={`Remove ${m.name || "model"}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <Field label="Name users see">
                    <input value={m.name} onChange={(e) => update(i, { name: e.target.value })} maxLength={40} placeholder="Jin 5.2 Mini" className={inputClass} required />
                  </Field>
                  <Field label="Short description">
                    <input value={m.tagline} onChange={(e) => update(i, { tagline: e.target.value })} maxLength={90} placeholder="Fast, natural rewrites for everyday text" className={inputClass} />
                  </Field>
                  <Field
                    label="AI model that does the rewriting"
                    hint={
                      missing
                        ? m.model === "auto" ? "No AI Writer model is enabled yet." : "This AI model was deleted. Pick another."
                        : m.model === "auto" && defaultAi
                          ? `Uses ${defaultAi.displayName}, the AI Writer default.`
                          : "About one request per 300 words of text."
                    }
                  >
                    <select value={m.model} onChange={(e) => update(i, { model: e.target.value })} className={inputClass}>
                      <option value="auto">Automatic (AI Writer default model)</option>
                      {aiModels.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.displayName}
                          {a.enabled ? "" : " (hidden from AI Writer)"}
                        </option>
                      ))}
                      {missing && m.model !== "auto" && <option value={m.model}>Deleted model</option>}
                    </select>
                  </Field>
                  <div className="grid content-start gap-2.5 pt-0.5 text-[0.8125rem] text-stone-700">
                    {([
                      ["enabled", "Show in the Humanizer", "Hidden models can't be used."],
                      ["paidOnly", "Paid plans only", "Free users see it with a lock and an upgrade link."],
                      ["thorough", "Extra polishing pass", "Rewrites again while the text still reads machine-like. Slower, more AI requests."],
                    ] as const).map(([key, label, hint]) => (
                      <div key={key} className="flex items-start gap-3">
                        <Toggle checked={m[key]} onChange={(v) => update(i, { [key]: v })} label={`${label}: ${m.name || `model ${i + 1}`}`} />
                        <span className="leading-tight">
                          {label}
                          <span className="block text-[0.71875rem] text-stone-500">{hint}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          {sameBacking && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[0.78125rem] text-amber-900">
              All visible humanizer models use the same AI model. Give your premium model a stronger AI model so it really rewrites better.
            </p>
          )}

          {models.length < MAX_MODELS && (
            <button type="button" onClick={add} className={buttonClass("secondary", "sm")}>
              <Plus size={14} /> Add a model
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-5 py-3">
          <SubmitButton>Save humanizer settings</SubmitButton>
        </div>
      </AdminForm>

      {saved.some((m) => m.enabled) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-3">
          <p className="text-[0.78125rem] text-stone-500">Save first, then humanize a sample academic paragraph at level 6.</p>
          <div className="flex flex-wrap gap-2">
            {saved.filter((m) => m.enabled).map((m) => (
              <ActionButton key={m.id} action={testHumanizer} fields={{ id: m.id }} size="sm">
                <FlaskConical size={14} /> Test {m.name}
              </ActionButton>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
