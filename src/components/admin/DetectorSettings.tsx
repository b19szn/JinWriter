"use client";

import { useState } from "react";
import { FlaskConical, ScanSearch } from "lucide-react";
import { saveDetector, testDetector } from "@/app/actions/detector-admin";
import { EXTERNAL_KINDS, EXTERNAL_META, type DetectorAdminView, type ExternalKind } from "@/lib/detector/shared";
import type { ModelAdminView } from "@/lib/ai/shared";
import { ActionButton, AdminForm, SubmitButton, inputClass } from "./actions-ui";
import { Field, SecretField } from "./GatewaySettings";
import { Badge } from "./ui";

export default function DetectorSettings({ config, models }: { config: DetectorAdminView; models: ModelAdminView[] }) {
  const [judge, setJudge] = useState(config.judge);
  const [externalKind, setExternalKind] = useState<ExternalKind>(config.externalKind);
  const defaultModel = models.find((m) => m.enabled && m.isDefault) ?? models.find((m) => m.enabled);
  const judgeMissing = judge !== "auto" && judge !== "off" && !models.some((m) => m.id === judge);
  const engines = 2 + (judge === "off" || (judge === "auto" && !defaultModel) ? 0 : 1) + (config.externalKind !== "none" && config.externalKey.set ? 1 : 0);

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <AdminForm action={saveDetector} fields={{ judge, externalKind }}>
        <div className="flex flex-wrap items-start gap-3 border-b border-stone-100 p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-50 text-ink-700">
            <ScanSearch size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal text-stone-900">AI Detector</h2>
              <Badge tone={engines >= 3 ? "green" : "neutral"}>{engines} of 4 engines on</Badge>
            </div>
            <p className="mt-0.5 text-[0.8125rem] text-stone-500">
              The built-in deep-learning classifier and stylometric engine always run, and the classifier does most of the work. A neural judge and a paid reference classifier add second opinions.
              Customers only see the generic engine names.
            </p>
          </div>
        </div>

        <div className="grid gap-5 p-5 md:grid-cols-2">
          <Field
            label="Neural forensic judge"
            hint={
              judge === "auto"
                ? defaultModel
                  ? `Uses ${defaultModel.displayName}, the AI Writer default. A fast, capable model works best.`
                  : "No AI Writer model is enabled yet, so the judge is off."
                : judge === "off"
                  ? "Scores will come from stylometry and the reference classifier only."
                  : "Runs once per scan; each scan uses one request on this model's provider."
            }
          >
            <select value={judge} onChange={(e) => setJudge(e.target.value)} className={inputClass}>
              <option value="auto">Automatic (AI Writer default model)</option>
              <option value="off">Off</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                  {m.enabled ? "" : " (hidden from AI Writer)"}
                </option>
              ))}
              {judgeMissing && <option value={judge}>Deleted model</option>}
            </select>
          </Field>

          <Field
            label="Reference classifier"
            hint="A dedicated, trained AI-detection API. It carries the most weight in the final score, and its usage is billed by that vendor."
          >
            <select value={externalKind} onChange={(e) => setExternalKind(e.target.value as ExternalKind)} className={inputClass}>
              {EXTERNAL_KINDS.map((k) => (
                <option key={k} value={k}>
                  {EXTERNAL_META[k].title}
                </option>
              ))}
            </select>
          </Field>

          {externalKind !== "none" && (
            <div className="md:col-span-2">
              <SecretField
                key={externalKind}
                name="apiKey"
                label={`${EXTERNAL_META[externalKind].title} key`}
                state={externalKind === config.externalKind ? config.externalKey : undefined}
                placeholder="API key"
                hint={EXTERNAL_META[externalKind].keyHint}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-5 py-3">
          <SubmitButton>Save detector settings</SubmitButton>
        </div>
      </AdminForm>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-3">
        <p className="text-[0.78125rem] text-stone-500">Save first, then scan a known AI-written paragraph with every engine.</p>
        <ActionButton action={testDetector} size="sm">
          <FlaskConical size={14} /> Test detector
        </ActionButton>
      </div>
    </section>
  );
}
