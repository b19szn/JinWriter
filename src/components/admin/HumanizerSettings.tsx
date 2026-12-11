"use client";

import { useState } from "react";
import { FlaskConical, PenLine } from "lucide-react";
import { saveHumanizer, testHumanizer } from "@/app/actions/humanizer-admin";
import type { ModelAdminView } from "@/lib/ai/shared";
import { ActionButton, AdminForm, SubmitButton, inputClass } from "./actions-ui";
import { Field } from "./GatewaySettings";
import { Badge } from "./ui";

export default function HumanizerSettings({ model: current, models }: { model: string; models: ModelAdminView[] }) {
  const [model, setModel] = useState(current);
  const defaultModel = models.find((m) => m.enabled && m.isDefault) ?? models.find((m) => m.enabled);
  const missing = model !== "auto" && !models.some((m) => m.id === model);
  const ready = model === "auto" ? Boolean(defaultModel) : !missing;

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <AdminForm action={saveHumanizer} fields={{ model }}>
        <div className="flex flex-wrap items-start gap-3 border-b border-stone-100 p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-50 text-ink-700">
            <PenLine size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal text-stone-900">AI Humanizer</h2>
              <Badge tone={ready ? "green" : "amber"}>{ready ? "Ready" : "No model"}</Badge>
            </div>
            <p className="mt-0.5 text-[0.8125rem] text-stone-500">
              The model that rewrites text. Citations, quotes, numbers and statistics are locked and checked after every rewrite, so meaning is never changed silently.
            </p>
          </div>
        </div>
        <div className="p-5">
          <Field
            label="Rewriting model"
            hint={
              model === "auto"
                ? defaultModel
                  ? `Uses ${defaultModel.displayName}, the AI Writer default. A strong writing model (not the cheapest) gives the most natural results.`
                  : "No AI Writer model is enabled yet, so the humanizer can't run."
                : "Each humanization sends about one request per 300 words to this model's provider."
            }
          >
            <select value={model} onChange={(e) => setModel(e.target.value)} className={`${inputClass} md:max-w-md`}>
              <option value="auto">Automatic (AI Writer default model)</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                  {m.enabled ? "" : " (hidden from AI Writer)"}
                </option>
              ))}
              {missing && <option value={model}>Deleted model</option>}
            </select>
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-5 py-3">
          <SubmitButton>Save humanizer settings</SubmitButton>
        </div>
      </AdminForm>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-3">
        <p className="text-[0.78125rem] text-stone-500">Save first, then humanize a sample academic paragraph to check the result.</p>
        <ActionButton action={testHumanizer} size="sm">
          <FlaskConical size={14} /> Test humanizer
        </ActionButton>
      </div>
    </section>
  );
}
