"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { saveGateway, setupWebhook, testGateway } from "@/app/actions/billing-admin";
import type { GatewayAdminView, GatewayConfigs, ManualMethod } from "@/lib/billing/gateways-shared";
import { GATEWAY_META } from "@/lib/billing/gateways-shared";
import { NETWORKS, type TokenSymbol } from "@/lib/billing/networks";
import type { ProviderId } from "@/lib/billing/shared";
import { ActionButton, AdminForm, SubmitButton, buttonClass, inputClass } from "./actions-ui";
import { Badge } from "./ui";
import { useKeepChecked } from "./useKeepChecked";

// ── Small pieces ────────────────────────────────────────────────────────────

export function Toggle({ checked, onChange, label, name }: { checked: boolean; onChange: (v: boolean) => void; label: string; name?: string }) {
  const ref = useKeepChecked(checked);
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
      <input ref={ref} type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" aria-label={label} />
      <span className="h-6 w-11 rounded-full bg-stone-300 transition-colors peer-checked:bg-ink-700 peer-focus-visible:ring-2 peer-focus-visible:ring-ink-300 peer-focus-visible:ring-offset-2" />
      <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
    </label>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="block">
      <span className="mb-1 block text-[0.78125rem] font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.71875rem] leading-snug text-stone-500">{hint}</span>}
    </div>
  );
}

/** A secret input: shows that a value is saved (last 4 chars) without ever revealing it. */
export function SecretField({
  name,
  label,
  state,
  placeholder,
  hint,
}: {
  name: string;
  label: string;
  state?: { set: boolean; hint: string };
  placeholder?: string;
  hint?: React.ReactNode;
}) {
  const [editing, setEditing] = useState(!state?.set);
  const [clear, setClear] = useState(false);
  // Controlled, so a failed save (React resets forms after actions) doesn't wipe what was typed.
  const [value, setValue] = useState("");
  // After a save changes the stored key, go back to the "Saved …1234" view.
  const [prevHint, setPrevHint] = useState(state?.hint);
  if (state?.hint !== prevHint) {
    setPrevHint(state?.hint);
    setEditing(!state?.set);
    setValue("");
    setClear(false);
  }
  return (
    <Field label={label} hint={hint}>
      {editing ? (
        <div className="flex gap-2">
          <input
            name={`secret_${name}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={placeholder}
            className={`${inputClass} font-mono text-[0.78125rem]`}
          />
          {state?.set && (
            <button type="button" onClick={() => setEditing(false)} className={buttonClass("ghost", "sm")}>
              Keep
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-9 flex-1 items-center gap-2 rounded-lg border px-3 text-[0.8125rem] ${
              clear ? "border-rose-200 bg-rose-50 text-rose-700 line-through" : "border-stone-200 bg-stone-50 text-stone-700"
            }`}
          >
            <KeyRound size={14} className="text-stone-400" aria-hidden="true" />
            Saved <span className="font-mono text-stone-500">{state?.hint}</span>
          </span>
          {clear && <input type="hidden" name={`clear_${name}`} value="1" />}
          <button type="button" onClick={() => setEditing(true)} className={buttonClass("secondary", "sm")}>
            Replace
          </button>
          <button
            type="button"
            onClick={() => setClear((c) => !c)}
            className={buttonClass("ghost", "sm")}
            aria-label={clear ? `Keep ${label}` : `Remove ${label}`}
            title={clear ? "Undo remove" : "Remove"}
          >
            {clear ? "Undo" : <Trash2 size={14} />}
          </button>
        </div>
      )}
    </Field>
  );
}

function CopyText({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5">
      <code className="min-w-0 flex-1 break-all text-[0.75rem] text-stone-800">{value}</code>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {}
        }}
        className="shrink-0 text-stone-500 hover:text-stone-900"
        aria-label="Copy"
      >
        {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
      </button>
    </span>
  );
}

function StatusBadge({ g }: { g: GatewayAdminView }) {
  if (!g.enabled) return <Badge>Off</Badge>;
  if (g.info.problem) return <Badge tone="amber">Needs setup</Badge>;
  return <Badge tone="green">Live for customers</Badge>;
}

/** Card frame shared by every gateway: header with toggle, form body, and a tools row. */
function GatewayCard<K extends ProviderId>({
  g,
  config,
  enabled,
  setEnabled,
  children,
  tools,
  mode,
}: {
  g: GatewayAdminView<K>;
  config: GatewayConfigs[K];
  enabled: boolean;
  setEnabled: (v: boolean) => void;
  children: React.ReactNode;
  tools?: React.ReactNode;
  mode?: string;
}) {
  const meta = GATEWAY_META[g.id];
  return (
    <section id={g.id} className="scroll-mt-6 rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      {/* Every value comes from React state as a hidden field: React resets forms after an
          action, which would otherwise flip checkboxes back to their first-render state. */}
      <AdminForm
        action={saveGateway}
        fields={{ gateway: g.id, config: JSON.stringify(config), enabled: enabled ? "on" : "", ...(mode ? { mode } : {}) }}
      >
        <div className="flex items-start gap-4 border-b border-stone-100 p-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-sans text-[1rem] font-semibold tracking-normal text-stone-900">{meta.title}</h2>
              <StatusBadge g={g} />
            </div>
            <p className="mt-1 text-[0.8125rem] text-stone-500">{meta.blurb}</p>
            {g.enabled && g.info.problem && <p className="mt-1.5 text-[0.78125rem] font-medium text-amber-800">{g.info.problem}</p>}
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="hidden text-[0.78125rem] text-stone-500 sm:inline">{enabled ? "On" : "Off"}</span>
            <Toggle checked={enabled} onChange={setEnabled} label={`Turn ${meta.title} on or off`} />
          </div>
        </div>
        <div className="space-y-4 p-5">{children}</div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-5 py-3">
          <SubmitButton>Save {meta.title}</SubmitButton>
        </div>
      </AdminForm>
      {tools && <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 bg-stone-50/60 px-5 py-3">{tools}</div>}
    </section>
  );
}

// ── Gateways ────────────────────────────────────────────────────────────────

function StripeCard({ g, webhookUrl }: { g: GatewayAdminView<"stripe">; webhookUrl: string }) {
  const [enabled, setEnabled] = useState(g.enabled);
  return (
    <GatewayCard
      g={g}
      config={{}}
      enabled={enabled}
      setEnabled={setEnabled}
      tools={
        <>
          <ActionButton action={testGateway} fields={{ gateway: "stripe" }} size="sm">
            Test connection
          </ActionButton>
          <ActionButton action={setupWebhook} fields={{ gateway: "stripe" }} size="sm" variant="secondary">
            {g.secrets.webhookSecret?.set ? "Recreate webhook" : "Set up webhook automatically"}
          </ActionButton>
          <span className="text-[0.75rem] text-stone-500">Save your key first, then set up the webhook.</span>
        </>
      }
    >
      {g.info.mode && (
        <p className="text-[0.78125rem] text-stone-600">
          Mode (from your key): <Badge tone={g.info.mode === "live" ? "green" : "amber"}>{g.info.mode === "live" ? "Live" : "Test"}</Badge>
        </p>
      )}
      <SecretField
        name="secretKey"
        label="Secret key"
        state={g.secrets.secretKey}
        placeholder="sk_live_… or sk_test_…"
        hint="Stripe Dashboard → Developers → API keys. A restricted key works too if it can write Checkout Sessions, Subscriptions and Webhook Endpoints."
      />
      <SecretField
        name="webhookSecret"
        label="Webhook signing secret"
        state={g.secrets.webhookSecret}
        placeholder="whsec_…"
        hint="Filled in for you by “Set up webhook automatically”. Or add an endpoint yourself in Stripe and paste its secret."
      />
      <Field label="Webhook URL" hint="Events: checkout.session.completed, checkout.session.async_payment_succeeded, invoice.paid, customer.subscription.updated, customer.subscription.deleted">
        <CopyText value={webhookUrl} />
      </Field>
    </GatewayCard>
  );
}

function PaddleCard({ g, webhookUrl, paymentLink }: { g: GatewayAdminView<"paddle">; webhookUrl: string; paymentLink: string }) {
  const [enabled, setEnabled] = useState(g.enabled);
  const [mode, setMode] = useState(g.mode);
  const [clientToken, setClientToken] = useState(g.config.clientToken);
  return (
    <GatewayCard
      g={g}
      config={{ clientToken }}
      enabled={enabled}
      setEnabled={setEnabled}
      mode={mode}
      tools={
        <>
          <ActionButton action={testGateway} fields={{ gateway: "paddle" }} size="sm">
            Test connection
          </ActionButton>
          <ActionButton action={setupWebhook} fields={{ gateway: "paddle" }} size="sm" variant="secondary">
            {g.secrets.webhookSecret?.set ? "Recreate webhook" : "Set up webhook automatically"}
          </ActionButton>
          <span className="text-[0.75rem] text-stone-500">Save your keys first, then set up the webhook.</span>
        </>
      }
    >
      <Field label="Environment">
        <div role="radiogroup" className="inline-flex rounded-lg border border-stone-300 p-0.5">
          {(["test", "live"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1 text-[0.8125rem] font-medium ${mode === m ? "bg-ink-700 text-white" : "text-stone-600 hover:text-stone-900"}`}
            >
              {m === "test" ? "Sandbox" : "Live"}
            </button>
          ))}
        </div>
      </Field>
      <SecretField
        name="apiKey"
        label="API key"
        state={g.secrets.apiKey}
        placeholder={mode === "live" ? "pdl_live_apikey_…" : "pdl_sdbx_apikey_…"}
        hint="Paddle → Developer tools → Authentication. Needs transaction, subscription and notification-setting write access."
      />
      <Field label="Client-side token" hint="Paddle → Developer tools → Authentication → Client-side tokens. Safe to show in the browser.">
        <input
          value={clientToken}
          onChange={(e) => setClientToken(e.target.value)}
          placeholder={mode === "live" ? "live_…" : "test_…"}
          className={`${inputClass} font-mono text-[0.78125rem]`}
        />
      </Field>
      <SecretField name="webhookSecret" label="Webhook secret key" state={g.secrets.webhookSecret} placeholder="pdl_ntfset_…" hint="Filled in for you by “Set up webhook automatically”." />
      <Field label="Webhook URL">
        <CopyText value={webhookUrl} />
      </Field>
      <div className="rounded-lg bg-ink-50 px-3 py-2.5 text-[0.78125rem] leading-relaxed text-ink-900">
        In Paddle → Checkout → Checkout settings, set the <strong>default payment link</strong> to <code className="break-all">{paymentLink}</code>.
        For live payments, Paddle must also approve your domain.
      </div>
    </GatewayCard>
  );
}

function CryptomusCard({ g, callbackUrl }: { g: GatewayAdminView<"cryptomus">; callbackUrl: string }) {
  const [enabled, setEnabled] = useState(g.enabled);
  const [merchantId, setMerchantId] = useState(g.config.merchantId);
  const [lifetime, setLifetime] = useState(g.config.lifetimeMinutes);
  return (
    <GatewayCard
      g={g}
      config={{ merchantId, lifetimeMinutes: lifetime }}
      enabled={enabled}
      setEnabled={setEnabled}
      tools={
        <ActionButton action={testGateway} fields={{ gateway: "cryptomus" }} size="sm">
          Test connection
        </ActionButton>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Merchant ID" hint="Cryptomus → Business → your merchant → Settings.">
          <input value={merchantId} onChange={(e) => setMerchantId(e.target.value)} placeholder="xxxxxxxx-xxxx-…" className={`${inputClass} font-mono text-[0.78125rem]`} />
        </Field>
        <Field label="Invoice lifetime (minutes)">
          <input type="number" min={5} max={720} value={lifetime} onChange={(e) => setLifetime(Number(e.target.value))} className={inputClass} />
        </Field>
      </div>
      <SecretField name="apiKey" label="Payment API key" state={g.secrets.apiKey} hint="Use the payment key, not the payout key." />
      <Field label="Callback URL" hint="Sent with every invoice automatically. No setup needed in Cryptomus.">
        <CopyText value={callbackUrl} />
      </Field>
    </GatewayCard>
  );
}

function CryptoCard({ g }: { g: GatewayAdminView<"crypto"> }) {
  const [enabled, setEnabled] = useState(g.enabled);
  const [windowMinutes, setWindowMinutes] = useState(g.config.windowMinutes);
  const [networks, setNetworks] = useState(g.config.networks);
  const [openNet, setOpenNet] = useState<string | null>(null);
  const update = (id: string, patch: Partial<GatewayConfigs["crypto"]["networks"][string]>) =>
    setNetworks((n) => ({ ...n, [id]: { ...n[id], ...patch } }));
  const enabledCount = Object.values(networks).filter((n) => n.enabled).length;

  return (
    <GatewayCard
      g={g}
      config={{ windowMinutes, networks }}
      enabled={enabled}
      setEnabled={setEnabled}
      tools={
        <>
          <span className="text-[0.75rem] text-stone-500">Test a saved network:</span>
          {NETWORKS.filter((n) => g.config.networks[n.id]?.enabled).map((n) => (
            <ActionButton key={n.id} action={testGateway} fields={{ gateway: "crypto", network: n.id }} size="sm">
              {n.name}
            </ActionButton>
          ))}
          {!Object.values(g.config.networks).some((n) => n.enabled) && <span className="text-[0.75rem] text-stone-400">none turned on yet</span>}
        </>
      }
    >
      <div className="rounded-lg bg-ink-50 px-3 py-2.5 text-[0.78125rem] leading-relaxed text-ink-900">
        Payments go straight to your own wallets; no private keys are stored. Each order gets a unique amount (e.g. 20.0037 USDT) so
        we can match it on the blockchain and activate the plan automatically. Use an address you control (not an exchange deposit
        address that needs a memo/tag).
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Time to pay (minutes)" hint="Late payments within 24 hours are still matched.">
          <input type="number" min={15} max={1440} value={windowMinutes} onChange={(e) => setWindowMinutes(Number(e.target.value))} className={inputClass} />
        </Field>
        <SecretField name="tronApiKey" label="TronGrid API key (optional)" state={g.secrets.tronApiKey} hint="Raises Tron rate limits. Free at trongrid.io." />
      </div>

      <div>
        <p className="mb-2 text-[0.78125rem] font-medium text-stone-700">
          Networks <span className="font-normal text-stone-500">· {enabledCount} on</span>
        </p>
        <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200">
          {NETWORKS.map((net) => {
            const c = networks[net.id];
            const expanded = openNet === net.id;
            const tokens = Object.keys(net.tokens) as TokenSymbol[];
            return (
              <li key={net.id} className={c.enabled ? "bg-white" : "bg-stone-50/50"}>
                <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <Toggle checked={c.enabled} onChange={(v) => update(net.id, { enabled: v })} label={`Accept payments on ${net.name}`} />
                  <div className="min-w-[140px]">
                    <p className="text-[0.84375rem] font-medium text-stone-900">{net.name}</p>
                    <p className="text-[0.71875rem] text-stone-500">{net.standard}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {tokens.map((t) => {
                      const on = c.tokens.includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={on}
                          onClick={() => update(net.id, { tokens: on ? c.tokens.filter((x) => x !== t) : [...c.tokens, t] })}
                          className={`rounded-full px-2.5 py-0.5 text-[0.71875rem] font-semibold ring-1 ring-inset ${
                            on ? "bg-ink-50 text-ink-800 ring-ink-200" : "bg-white text-stone-400 ring-stone-200 line-through"
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    value={c.address}
                    onChange={(e) => update(net.id, { address: e.target.value.trim() })}
                    placeholder={net.kind === "evm" ? "0x… wallet address" : net.kind === "tron" ? "T… wallet address" : "Solana wallet address"}
                    aria-label={`${net.name} wallet address`}
                    spellCheck={false}
                    className={`${inputClass} min-w-[220px] flex-1 font-mono text-[0.78125rem]`}
                  />
                  <button
                    type="button"
                    onClick={() => setOpenNet(expanded ? null : net.id)}
                    aria-expanded={expanded}
                    className="inline-flex items-center gap-1 text-[0.75rem] text-stone-500 hover:text-stone-900"
                  >
                    Advanced <ChevronDown size={13} className={expanded ? "rotate-180" : ""} />
                  </button>
                </div>
                {expanded && (
                  <div className="grid gap-4 border-t border-stone-100 bg-stone-50/60 px-4 py-3 sm:grid-cols-3">
                    <Field label="Confirmations" hint={`Default ${net.defaultConfirmations}`}>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={c.confirmations}
                        onChange={(e) => update(net.id, { confirmations: Number(e.target.value) })}
                        className={inputClass}
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <Field label="RPC / API URL" hint={`Leave empty for the free public endpoint (${net.defaultRpc}). A private RPC is more reliable.`}>
                        <input
                          value={c.rpcUrl}
                          onChange={(e) => update(net.id, { rpcUrl: e.target.value.trim() })}
                          placeholder={net.defaultRpc}
                          className={`${inputClass} font-mono text-[0.75rem]`}
                        />
                      </Field>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </GatewayCard>
  );
}

function ManualCard({ g }: { g: GatewayAdminView<"manual"> }) {
  const [enabled, setEnabled] = useState(g.enabled);
  const [methods, setMethods] = useState<ManualMethod[]>(g.config.methods);
  const update = (i: number, patch: Partial<ManualMethod>) => setMethods((m) => m.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <GatewayCard g={g} config={{ methods }} enabled={enabled} setEnabled={setEnabled}>
      <p className="text-[0.78125rem] text-stone-600">
        Customers see your instructions and a payment reference, pay you directly, then submit their transaction ID. You approve it
        in Payments.
      </p>
      <ul className="space-y-3">
        {methods.map((m, i) => (
          <li key={m.id} className="space-y-3 rounded-lg border border-stone-200 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Toggle checked={m.enabled} onChange={(v) => update(i, { enabled: v })} label={`Offer ${m.name || "this method"}`} />
              <input
                value={m.name}
                onChange={(e) => update(i, { name: e.target.value })}
                placeholder="Method name, e.g. Bank transfer"
                aria-label="Method name"
                maxLength={80}
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={() => setMethods((ms) => ms.filter((_, j) => j !== i))}
                className={buttonClass("ghost", "sm")}
                aria-label={`Remove ${m.name || "method"}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <textarea
              value={m.instructions}
              onChange={(e) => update(i, { instructions: e.target.value })}
              rows={4}
              maxLength={2000}
              aria-label="Payment instructions"
              placeholder={"Account name: …\nAccount number: …\nBank / wallet: …\nPut your payment reference in the note."}
              className={inputClass}
            />
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() =>
          setMethods((m) => [...m, { id: Math.random().toString(36).slice(2, 10), name: "", instructions: "", enabled: true }])
        }
        className={buttonClass("secondary", "sm")}
      >
        <Plus size={14} /> Add a payment method
      </button>
    </GatewayCard>
  );
}

export default function GatewaySettings({
  gateways,
  urls,
}: {
  gateways: { [K in ProviderId]: GatewayAdminView<K> };
  urls: { stripe: string; paddle: string; cryptomus: string; paddleLink: string };
}) {
  return (
    <div className="space-y-6">
      <StripeCard g={gateways.stripe} webhookUrl={urls.stripe} />
      <PaddleCard g={gateways.paddle} webhookUrl={urls.paddle} paymentLink={urls.paddleLink} />
      <CryptomusCard g={gateways.cryptomus} callbackUrl={urls.cryptomus} />
      <CryptoCard g={gateways.crypto} />
      <ManualCard g={gateways.manual} />
    </div>
  );
}
