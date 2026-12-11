"use client";

import { useState, useTransition } from "react";
import { Bot, Download, Loader2, Plug, Plus, Trash2 } from "lucide-react";
import {
  deleteModel,
  deleteProvider,
  fetchProviderModels,
  saveModel,
  saveProvider,
  testModel,
  testProvider,
} from "@/app/actions/ai-admin";
import {
  COMPATIBLE_PRESETS,
  PROVIDER_KINDS,
  PROVIDER_META,
  slugify,
  type ModelAdminView,
  type ProviderAdminView,
  type ProviderKind,
} from "@/lib/ai/shared";
import { ActionButton, AdminForm, SubmitButton, buttonClass, inputClass } from "./actions-ui";
import { Field, SecretField, Toggle } from "./GatewaySettings";
import { Badge, EmptyState } from "./ui";

const n = (v: number) => v.toLocaleString("en-US");

function SectionTitle({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal text-stone-900">{title}</h2>
        <p className="mt-0.5 text-[0.8125rem] text-stone-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

const cardClass = "rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]";

// ── Providers ───────────────────────────────────────────────────────────────

const BLANK_PROVIDER: ProviderAdminView = {
  id: "",
  name: "",
  kind: "openai",
  baseUrl: "",
  enabled: true,
  apiKey: { set: false, hint: "" },
  modelCount: 0,
};

function ProviderCard({ p, onDone, canCancel }: { p: ProviderAdminView; onDone?: () => void; canCancel?: boolean }) {
  const isNew = !p.id;
  const [name, setName] = useState(p.name);
  const [kind, setKind] = useState<ProviderKind>(p.kind);
  const [baseUrl, setBaseUrl] = useState(p.baseUrl);
  const [enabled, setEnabled] = useState(p.enabled);
  const meta = PROVIDER_META[kind];

  return (
    <section className={cardClass}>
      <AdminForm
        action={saveProvider}
        fields={{ id: p.id, name, kind, baseUrl, enabled: enabled ? "on" : "" }}
        onSuccess={onDone}
      >
        <div className="flex items-start gap-4 border-b border-stone-100 p-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">{isNew ? "New provider" : p.name}</h3>
              {!isNew && <Badge>{PROVIDER_META[p.kind].title}</Badge>}
              {!isNew && (!p.enabled ? <Badge>Off</Badge> : !p.apiKey.set && p.kind !== "openai_compatible" ? <Badge tone="amber">No API key</Badge> : <Badge tone="green">Connected</Badge>)}
            </div>
            {!isNew && (
              <p className="mt-1 text-[0.78125rem] text-stone-500">
                Used by {p.modelCount} model{p.modelCount === 1 ? "" : "s"}. Only admins ever see this provider.
              </p>
            )}
          </div>
          <Toggle checked={enabled} onChange={setEnabled} label={`Turn ${name || "provider"} on or off`} />
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name (admin only)">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. OpenAI main" className={inputClass} />
            </Field>
            <Field label="Type">
              <select value={kind} onChange={(e) => setKind(e.target.value as ProviderKind)} className={inputClass}>
                {PROVIDER_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {PROVIDER_META[k].title}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            label={kind === "openai_compatible" ? "Base URL" : "Base URL (optional)"}
            hint={
              kind === "openai_compatible" ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  Presets:
                  {COMPATIBLE_PRESETS.map((pr) => (
                    <button
                      key={pr.url}
                      type="button"
                      onClick={() => {
                        setBaseUrl(pr.url);
                        if (!name) setName(pr.name);
                      }}
                      className="rounded-full bg-stone-100 px-2 py-0.5 text-[0.71875rem] font-medium text-stone-700 hover:bg-stone-200"
                    >
                      {pr.name}
                    </button>
                  ))}
                </span>
              ) : (
                `Leave empty for ${meta.defaultBaseUrl}. Set it to use a proxy or a regional endpoint.`
              )
            }
          >
            <input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value.trim())}
              placeholder={meta.defaultBaseUrl || "https://api.example.com/v1"}
              spellCheck={false}
              className={`${inputClass} font-mono text-[0.78125rem]`}
            />
          </Field>
          <SecretField
            name="apiKey"
            label={kind === "openai_compatible" ? "API key (if the server needs one)" : "API key"}
            state={p.apiKey}
            placeholder={meta.keyPlaceholder}
            hint={`${meta.keyHint} Stored encrypted and never shown again.`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-5 py-3">
          {canCancel && (
            <button type="button" onClick={onDone} className={buttonClass("ghost")}>
              Cancel
            </button>
          )}
          <SubmitButton>{isNew ? "Add provider" : "Save"}</SubmitButton>
        </div>
      </AdminForm>

      {!isNew && (
        <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 bg-stone-50/60 px-5 py-3">
          <ActionButton action={testProvider} fields={{ id: p.id }} size="sm">
            Test connection
          </ActionButton>
          <span className="flex-1" />
          <ActionButton
            action={deleteProvider}
            fields={{ id: p.id }}
            size="sm"
            variant="ghost"
            confirm={{
              title: `Delete ${p.name}?`,
              body: "Its saved API key is deleted too. Models that use it must be moved or deleted first.",
              confirmLabel: "Delete provider",
              danger: true,
            }}
          >
            <Trash2 size={14} /> Delete
          </ActionButton>
        </div>
      )}
    </section>
  );
}

// ── Models ──────────────────────────────────────────────────────────────────

function ModelCard({
  m,
  providers,
  plans,
  onCancel,
}: {
  m: ModelAdminView;
  providers: ProviderAdminView[];
  plans: { id: string; name: string }[];
  onCancel?: () => void;
}) {
  const isNew = !m.id;
  const [displayName, setDisplayName] = useState(m.displayName);
  const [slug, setSlug] = useState(m.slug);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [description, setDescription] = useState(m.description);
  const [creator, setCreator] = useState(m.creator);
  const [providerId, setProviderId] = useState(m.providerId);
  const [upstreamModel, setUpstreamModel] = useState(m.upstreamModel);
  const [instructions, setInstructions] = useState(m.instructions);
  const [maxOutputTokens, setMaxOutputTokens] = useState(String(m.maxOutputTokens));
  const [temperature, setTemperature] = useState(m.temperature === null ? "" : String(m.temperature));
  const [extraParams, setExtraParams] = useState(m.extraParams);
  const [planIds, setPlanIds] = useState<string[]>(m.planIds);
  const [enabled, setEnabled] = useState(m.enabled);
  const [isDefault, setIsDefault] = useState(m.isDefault);
  const [sort, setSort] = useState(String(m.sort));
  const [advanced, setAdvanced] = useState(false);

  const [options, setOptions] = useState<string[]>([]);
  const [loadMsg, setLoadMsg] = useState("");
  const [loading, startLoading] = useTransition();
  const provider = providers.find((p) => p.id === providerId);
  const listId = `models-${m.id || "new"}`;

  const loadModels = () =>
    startLoading(async () => {
      const r = await fetchProviderModels(providerId);
      setOptions(r.models);
      setLoadMsg(r.message);
    });

  return (
    <section className={cardClass}>
      <AdminForm
        action={saveModel}
        onSuccess={onCancel}
        fields={{
          id: m.id,
          displayName,
          slug: slug || slugify(displayName),
          description,
          creator,
          providerId,
          upstreamModel,
          instructions,
          maxOutputTokens,
          temperature,
          extraParams,
          planIds: JSON.stringify(planIds),
          enabled: enabled ? "on" : "",
          isDefault: isDefault ? "on" : "",
          sort,
        }}
      >
        <div className="flex items-start gap-4 border-b border-stone-100 p-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-700">
            <Bot size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">{displayName || "New model"}</h3>
              {!isNew &&
                (m.enabled ? (
                  provider?.enabled ? <Badge tone="green">Live</Badge> : <Badge tone="amber">Provider off</Badge>
                ) : (
                  <Badge>Off</Badge>
                ))}
              {m.isDefault && <Badge tone="ink">Default</Badge>}
            </div>
            <p className="mt-1 text-[0.78125rem] text-stone-500">
              {isNew ? (
                "Customers see the name and description. The provider and real model stay hidden."
              ) : (
                <>
                  Runs on <span className="font-medium text-stone-700">{provider?.name ?? "missing provider"}</span> ·{" "}
                  <code className="text-[0.75rem]">{m.upstreamModel}</code> · last 24h: {n(m.stats.requests)} replies
                  {m.stats.errors > 0 && <span className="text-rose-700">, {n(m.stats.errors)} failed</span>}, {n(m.stats.inputTokens)} in / {n(m.stats.outputTokens)} out tokens
                </>
              )}
            </p>
          </div>
          <Toggle checked={enabled} onChange={setEnabled} label={`Offer ${displayName || "this model"} to customers`} />
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Name customers see">
              <input
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                maxLength={40}
                placeholder="e.g. Jin 5.2"
                className={inputClass}
              />
            </Field>
            <Field label="Public ID" hint="Sent by the browser instead of the real model name.">
              <input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                maxLength={48}
                placeholder="jin-5.2"
                spellCheck={false}
                className={`${inputClass} font-mono text-[0.78125rem]`}
              />
            </Field>
            <Field label="Made by" hint="What the model says when asked who built it.">
              <input value={creator} onChange={(e) => setCreator(e.target.value)} maxLength={60} placeholder="JinWriter" className={inputClass} />
            </Field>
          </div>
          <Field label="Short description (shown in the model menu)">
            <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} placeholder="e.g. Fast everyday writing" className={inputClass} />
          </Field>

          <div className="grid gap-4 rounded-lg border border-stone-200 bg-stone-50/60 p-4 sm:grid-cols-2">
            <Field label="Provider (hidden)">
              <select value={providerId} onChange={(e) => setProviderId(e.target.value)} className={inputClass}>
                <option value="">Choose…</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({PROVIDER_META[p.kind].title}){p.enabled ? "" : " – off"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Real model ID (hidden)" hint={loadMsg || undefined}>
              <div className="flex gap-2">
                <input
                  value={upstreamModel}
                  onChange={(e) => setUpstreamModel(e.target.value.trim())}
                  list={listId}
                  placeholder={provider ? PROVIDER_META[provider.kind].modelPlaceholder : "e.g. gpt-5-nano"}
                  spellCheck={false}
                  className={`${inputClass} font-mono text-[0.78125rem]`}
                />
                <button
                  type="button"
                  onClick={loadModels}
                  disabled={!providerId || loading}
                  className={buttonClass("secondary")}
                  title="Load the provider's model list"
                  aria-label="Load the provider's model list"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                </button>
              </div>
              <datalist id={listId}>
                {options.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </Field>
          </div>

          <Field
            label="Instructions (optional)"
            hint="Added to the system prompt after the built-in identity rules, which always keep the model presenting itself by the name above."
          >
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={4}
              maxLength={8000}
              placeholder="e.g. Write in clear, friendly English. Prefer short paragraphs. Ask a question when the request is vague."
              className={inputClass}
            />
          </Field>

          <div>
            <p className="mb-2 text-[0.78125rem] font-medium text-stone-700">Plans that can use it</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <label className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
                <input type="checkbox" checked={planIds.length === 0} onChange={() => setPlanIds([])} className="h-4 w-4 accent-ink-700" />
                All plans
              </label>
              {plans.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
                  <input
                    type="checkbox"
                    checked={planIds.includes(p.id)}
                    onChange={(e) => setPlanIds((ids) => (e.target.checked ? [...ids, p.id] : ids.filter((x) => x !== p.id)))}
                    className="h-4 w-4 accent-ink-700"
                  />
                  {p.name}
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <label className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-4 w-4 accent-ink-700" />
              Default model
            </label>
            <label className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
              Order
              <input type="number" min={0} max={1000} value={sort} onChange={(e) => setSort(e.target.value)} className={`${inputClass} w-20`} />
            </label>
            <button type="button" onClick={() => setAdvanced((a) => !a)} aria-expanded={advanced} className="text-[0.78125rem] font-medium text-ink-700 hover:text-ink-800">
              {advanced ? "Hide advanced" : "Advanced settings"}
            </button>
          </div>

          {advanced && (
            <div className="grid gap-4 border-t border-stone-100 pt-4 sm:grid-cols-2">
              <Field label="Max reply length (tokens)" hint="Reasoning models count their thinking here too, so leave room.">
                <input type="number" min={16} max={200000} value={maxOutputTokens} onChange={(e) => setMaxOutputTokens(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Temperature" hint="Empty = provider default. Many newer models reject this setting.">
                <input type="number" min={0} max={2} step={0.1} value={temperature} onChange={(e) => setTemperature(e.target.value)} placeholder="default" className={inputClass} />
              </Field>
              <div className="sm:col-span-2">
                <Field
                  label="Extra request parameters (JSON)"
                  hint={'Merged into the provider request, e.g. {"reasoning_effort": "low"} for OpenAI, {"output_config": {"effort": "low"}} for Anthropic, or {"generationConfig": {"thinkingConfig": {"thinkingBudget": 0}}} for Gemini.'}
                >
                  <textarea
                    value={extraParams}
                    onChange={(e) => setExtraParams(e.target.value)}
                    rows={3}
                    spellCheck={false}
                    placeholder="{}"
                    className={`${inputClass} font-mono text-[0.78125rem]`}
                  />
                </Field>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-5 py-3">
          {onCancel && (
            <button type="button" onClick={onCancel} className={buttonClass("ghost")}>
              Cancel
            </button>
          )}
          <SubmitButton>{isNew ? "Add model" : "Save"}</SubmitButton>
        </div>
      </AdminForm>

      {!isNew && (
        <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 bg-stone-50/60 px-5 py-3">
          <ActionButton action={testModel} fields={{ id: m.id }} size="sm">
            Test identity
          </ActionButton>
          <span className="text-[0.75rem] text-stone-500">Asks the saved model who made it.</span>
          <span className="flex-1" />
          <ActionButton
            action={deleteModel}
            fields={{ id: m.id }}
            size="sm"
            variant="ghost"
            confirm={{
              title: `Delete ${m.displayName}?`,
              body: "Customers will no longer be able to pick it. Usage history is kept.",
              confirmLabel: "Delete model",
              danger: true,
            }}
          >
            <Trash2 size={14} /> Delete
          </ActionButton>
        </div>
      )}
    </section>
  );
}

// ── Page body ───────────────────────────────────────────────────────────────

export default function AISettings({
  providers,
  models,
  plans,
}: {
  providers: ProviderAdminView[];
  models: ModelAdminView[];
  plans: { id: string; name: string }[];
}) {
  const [addingProvider, setAddingProvider] = useState(providers.length === 0);
  const [addingModel, setAddingModel] = useState(false);
  const blankModel: ModelAdminView = {
    id: "",
    slug: "",
    displayName: "",
    description: "",
    creator: "JinWriter",
    providerId: providers.length === 1 ? providers[0].id : "",
    upstreamModel: "",
    instructions: "",
    maxOutputTokens: 8192,
    temperature: null,
    extraParams: "",
    planIds: [],
    enabled: true,
    isDefault: models.length === 0,
    sort: models.length,
    stats: { requests: 0, errors: 0, inputTokens: 0, outputTokens: 0 },
  };

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <SectionTitle
          title="Models"
          description="What customers pick in AI Writer. Each one answers as its own name and never reveals the provider behind it."
          action={
            !addingModel && (
              <button type="button" onClick={() => setAddingModel(true)} disabled={!providers.length} className={buttonClass("primary", "sm")}>
                <Plus size={14} /> Add model
              </button>
            )
          }
        />
        {addingModel && <ModelCard m={blankModel} providers={providers} plans={plans} onCancel={() => setAddingModel(false)} />}
        {models.map((m) => (
          <ModelCard key={m.id} m={m} providers={providers} plans={plans} />
        ))}
        {!models.length && !addingModel && (
          <div className={cardClass}>
            <EmptyState icon={Bot} title="No models yet">
              {providers.length ? "Add a model to make AI Writer available to customers." : "Connect a provider below first."}
            </EmptyState>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <SectionTitle
          title="Providers"
          description="API connections. Use OpenAI, Anthropic, Google, or any OpenAI-compatible service (OpenRouter, Groq, DeepSeek, Mistral, Ollama…)."
          action={
            !addingProvider && (
              <button type="button" onClick={() => setAddingProvider(true)} className={buttonClass("secondary", "sm")}>
                <Plug size={14} /> Add provider
              </button>
            )
          }
        />
        {addingProvider && <ProviderCard p={BLANK_PROVIDER} onDone={() => setAddingProvider(false)} canCancel={providers.length > 0} />}
        {providers.map((p) => (
          <ProviderCard key={p.id} p={p} />
        ))}
      </div>
    </div>
  );
}
