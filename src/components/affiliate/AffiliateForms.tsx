"use client";

import { useState } from "react";
import { Check, Copy, Pencil, Plus } from "lucide-react";
import { applyAffiliate, createLink, requestPayout, savePayoutDetails, updateLink } from "@/app/actions/affiliate";
import { DESTINATIONS, money } from "@/lib/affiliate/shared";
import { ActionButton, AdminForm, SubmitButton, buttonClass, inputClass } from "@/components/admin/actions-ui";
import { Field, Toggle } from "@/components/admin/GatewaySettings";

export function CopyLink({ url, compact }: { url: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  return (
    <span className={`flex min-w-0 items-center gap-2 rounded-lg border border-stone-200 bg-white ${compact ? "px-2.5 py-1" : "px-3 py-2"}`}>
      <code className={`min-w-0 flex-1 truncate text-stone-900 ${compact ? "text-[0.78125rem]" : "text-[0.875rem]"}`}>{url}</code>
      <button type="button" onClick={copy} className="flex shrink-0 items-center gap-1 text-[0.78125rem] font-medium text-ink-700 hover:text-ink-800" aria-label={`Copy ${url}`}>
        {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
        {!compact && (copied ? "Copied" : "Copy")}
      </button>
    </span>
  );
}

export function ApplyForm({ terms }: { terms: string }) {
  const [agree, setAgree] = useState(false);
  return (
    <AdminForm action={applyAffiliate} fields={{ agree: agree ? "on" : "" }} className="space-y-4">
      <Field label="Where will you promote JinWriter?" hint="Your website, channel, newsletter or audience, and roughly how big it is.">
        <textarea name="note" required minLength={10} maxLength={1000} rows={4} className={inputClass} />
      </Field>
      {terms && <p className="whitespace-pre-wrap rounded-lg bg-stone-50 p-3 text-[0.78125rem] leading-relaxed text-stone-600">{terms}</p>}
      <label className="flex items-center gap-2 text-[0.8125rem] text-stone-700">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="h-4 w-4 accent-ink-700" />I agree to the program terms
      </label>
      <SubmitButton disabled={!agree}>Apply</SubmitButton>
    </AdminForm>
  );
}

export function CreateLinkForm() {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("primary")}>
        <Plus size={15} /> New link
      </button>
    );
  }
  return (
    <AdminForm action={createLink} onSuccess={() => setOpen(false)} className="grid w-full gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <Field label="Link name (optional)" hint="Leave empty for a random one.">
        <input name="code" maxLength={32} placeholder="e.g. youtube" spellCheck={false} className={`${inputClass} font-mono text-[0.78125rem]`} />
      </Field>
      <Field label="Label (just for you)">
        <input name="label" maxLength={60} placeholder="e.g. YouTube description" className={inputClass} />
      </Field>
      <Field label="Sends people to">
        <select name="destination" defaultValue="/" className={inputClass}>
          {DESTINATIONS.map((d) => (
            <option key={d.path} value={d.path}>
              {d.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="flex gap-2">
        <SubmitButton>Create</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost")}>
          Cancel
        </button>
      </div>
    </AdminForm>
  );
}

export function EditLink({ link }: { link: { id: string; label: string; destination: string; active: boolean } }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState(link.label);
  const [destination, setDestination] = useState(link.destination);
  const [active, setActive] = useState(link.active);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("ghost", "sm")} aria-label="Edit link">
        <Pencil size={13} /> Edit
      </button>
    );
  }
  return (
    <AdminForm
      action={updateLink}
      onSuccess={() => setOpen(false)}
      fields={{ id: link.id, label, destination, active: active ? "on" : "" }}
      className="flex w-full flex-wrap items-end gap-3 rounded-lg bg-stone-50 p-3"
    >
      <Field label="Label">
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} className={`${inputClass} w-48`} />
      </Field>
      <Field label="Sends people to">
        <select value={destination} onChange={(e) => setDestination(e.target.value)} className={`${inputClass} w-44`}>
          {DESTINATIONS.map((d) => (
            <option key={d.path} value={d.path}>
              {d.label}
            </option>
          ))}
          {!DESTINATIONS.some((d) => d.path === destination) && <option value={destination}>{destination}</option>}
        </select>
      </Field>
      <label className="flex h-9 items-center gap-2 text-[0.8125rem] text-stone-700">
        <Toggle checked={active} onChange={setActive} label="Link on" /> On
      </label>
      <SubmitButton size="sm">Save</SubmitButton>
      <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost", "sm")}>
        Cancel
      </button>
    </AdminForm>
  );
}

export function PayoutDetailsForm({ methods, method: initialMethod, details: initialDetails }: { methods: string[]; method: string; details: string }) {
  const [method, setMethod] = useState(initialMethod || methods[0] || "");
  const [details, setDetails] = useState(initialDetails);
  return (
    <AdminForm action={savePayoutDetails} fields={{ method, details }} className="space-y-4">
      <Field label="Payout method">
        <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
          {methods.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Payout details" hint="E.g. your PayPal email, bank account (name, number, bank, SWIFT), or wallet address.">
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={1000} className={inputClass} />
      </Field>
      <SubmitButton variant="secondary">Save payout details</SubmitButton>
    </AdminForm>
  );
}

export function RequestPayoutButton({ balance, min, ready }: { balance: number; min: number; ready: boolean }) {
  if (!ready) return <p className="text-[0.78125rem] text-stone-500">Add your payout details to request a payout.</p>;
  if (balance < min || balance <= 0) {
    return <p className="text-[0.78125rem] text-stone-500">You can request a payout once {money(min)} is ready to pay.</p>;
  }
  return (
    <ActionButton
      action={requestPayout}
      variant="primary"
      confirm={{
        title: `Request ${money(balance)}?`,
        body: "We'll send everything that's ready to pay to your saved payout details.",
        confirmLabel: "Request payout",
      }}
    >
      Request payout of {money(balance)}
    </ActionButton>
  );
}
