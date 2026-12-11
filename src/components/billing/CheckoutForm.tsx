"use client";

import { useActionState, useState } from "react";
import { Bitcoin, Building2, CreditCard, Lock, Wallet, type LucideIcon } from "lucide-react";
import { startCheckout } from "@/app/actions/billing";
import { networkLabel, type ProviderId } from "@/lib/billing/shared";
import type { TokenSymbol } from "@/lib/billing/networks";
import { Notice, Submit, field } from "./forms";

export interface MethodOption {
  value: string;
  kind: ProviderId;
  title: string;
  subtitle: string;
  networks?: { id: string; name: string; standard: string; tokens: TokenSymbol[] }[];
}

const ICONS: Record<ProviderId, LucideIcon> = {
  stripe: CreditCard,
  paddle: Wallet,
  cryptomus: Bitcoin,
  crypto: Bitcoin,
  manual: Building2,
};

export default function CheckoutForm({
  planId,
  interval,
  amountLabel,
  methods,
}: {
  planId: string;
  interval: "month" | "year";
  amountLabel: string;
  methods: MethodOption[];
}) {
  const [state, formAction] = useActionState(startCheckout, undefined);
  const [selected, setSelected] = useState(methods[0]?.value ?? "");
  const crypto = methods.find((m) => m.kind === "crypto");
  const [networkId, setNetworkId] = useState(crypto?.networks?.[0]?.id ?? "");
  const network = crypto?.networks?.find((n) => n.id === networkId);
  const [token, setToken] = useState<TokenSymbol>(network?.tokens[0] ?? "USDT");
  const tokenForNet = network?.tokens.includes(token) ? token : (network?.tokens[0] ?? token);

  const method = selected === "crypto" ? `crypto:${networkId}:${tokenForNet}` : selected;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="interval" value={interval} />
      <input type="hidden" name="method" value={method} />

      <fieldset className="space-y-2.5">
        <legend className="sr-only">Payment method</legend>
        {methods.map((m) => {
          const Icon = ICONS[m.kind];
          const active = selected === m.value;
          return (
            <div
              key={m.value}
              className={`rounded-xl border bg-white transition-colors ${
                active ? "border-ink-600 ring-2 ring-ink-600/15" : "border-stone-200 hover:border-stone-300"
              }`}
            >
              <label className="flex cursor-pointer items-start gap-3.5 p-4">
                <input
                  type="radio"
                  name="method-choice"
                  value={m.value}
                  checked={active}
                  onChange={() => setSelected(m.value)}
                  className="mt-1 h-4 w-4 accent-ink-700"
                />
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-ink-700 text-white" : "bg-stone-100 text-stone-600"}`}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.875rem] font-medium text-stone-900">{m.title}</span>
                  <span className="mt-0.5 block text-[0.78125rem] leading-snug text-stone-500">{m.subtitle}</span>
                </span>
              </label>

              {active && m.kind === "crypto" && m.networks && (
                <div className="grid gap-3 border-t border-stone-100 px-4 py-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[0.78125rem] font-medium text-stone-700">Network</span>
                    <select value={networkId} onChange={(e) => setNetworkId(e.target.value)} className={field}>
                      {m.networks.map((n) => (
                        <option key={n.id} value={n.id}>
                          {networkLabel(n.name, n.standard)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div>
                    <span className="mb-1 block text-[0.78125rem] font-medium text-stone-700">Coin</span>
                    <div role="radiogroup" aria-label="Coin" className="flex gap-2">
                      {(network?.tokens ?? []).map((t) => (
                        <button
                          key={t}
                          type="button"
                          role="radio"
                          aria-checked={tokenForNet === t}
                          onClick={() => setToken(t)}
                          className={`h-[38px] flex-1 rounded-lg border text-[0.84375rem] font-medium ${
                            tokenForNet === t ? "border-ink-600 bg-ink-50 text-ink-800" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[0.75rem] text-stone-500 sm:col-span-2">
                    Send only {tokenForNet} on {network?.name}. Other coins or networks can&apos;t be recovered.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </fieldset>

      <Notice state={state} />

      <Submit full disabled={!selected} pendingText="Preparing your payment…">
        <Lock size={15} aria-hidden="true" /> Continue to pay {amountLabel}
      </Submit>
    </form>
  );
}
