"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import {
  addAdjustment,
  addAffiliate,
  adminCreateLink,
  markPayoutPaid,
  payNow,
  rejectPayout,
  saveAffiliateTerms,
  saveProgram,
  setReferrer,
} from "@/app/actions/affiliate-admin";
import {
  DESTINATIONS,
  money,
  termsLabel,
  type CommissionTerms,
  type CommissionType,
  type ProgramSettings,
  type RecurringMode,
} from "@/lib/affiliate/shared";
import { AdminForm, SubmitButton, buttonClass, inputClass } from "./actions-ui";
import { Field, Toggle } from "./GatewaySettings";

const centsToInput = (c: number) => (c / 100).toFixed(2).replace(/\.00$/, "");

// ── Commission terms editor (shared by program and per-affiliate forms) ────

function TermsFields({
  type,
  setType,
  value,
  setValue,
  recurring,
  setRecurring,
  months,
  setMonths,
}: {
  type: CommissionType;
  setType: (v: CommissionType) => void;
  value: string;
  setValue: (v: string) => void;
  recurring: RecurringMode;
  setRecurring: (v: RecurringMode) => void;
  months: string;
  setMonths: (v: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Commission type">
        <select value={type} onChange={(e) => setType(e.target.value as CommissionType)} className={inputClass}>
          <option value="percent">Percent of sale</option>
          <option value="fixed">Fixed amount per sale</option>
        </select>
      </Field>
      <Field label={type === "percent" ? "Rate (%)" : "Amount (USD)"}>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.84375rem] text-stone-400">{type === "percent" ? "%" : "$"}</span>
          <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" className={`${inputClass} pl-7`} />
        </div>
      </Field>
      <Field label="Pays on">
        <select value={recurring} onChange={(e) => setRecurring(e.target.value as RecurringMode)} className={inputClass}>
          <option value="once">First payment only</option>
          <option value="months">Every payment, for a while</option>
          <option value="lifetime">Every payment, for life</option>
        </select>
      </Field>
      {recurring === "months" && (
        <Field label="Months after sign-up">
          <input type="number" min={1} max={120} value={months} onChange={(e) => setMonths(e.target.value)} className={inputClass} />
        </Field>
      )}
    </div>
  );
}

const termsPreview = (type: CommissionType, value: string, recurring: RecurringMode, months: string): string => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "";
  const t: CommissionTerms = { type, value: Math.round(n * 100), recurring, months: Number(months) || 1 };
  return termsLabel(t);
};

// ── Program settings ────────────────────────────────────────────────────────

export function ProgramForm({ program }: { program: ProgramSettings }) {
  const [enabled, setEnabled] = useState(program.enabled);
  const [applicationsOpen, setApplicationsOpen] = useState(program.applicationsOpen);
  const [autoApprove, setAutoApprove] = useState(program.autoApprove);
  const [type, setType] = useState<CommissionType>(program.terms.type);
  const [value, setValue] = useState(program.terms.type === "percent" ? String(program.terms.value / 100) : centsToInput(program.terms.value));
  const [recurring, setRecurring] = useState<RecurringMode>(program.terms.recurring);
  const [months, setMonths] = useState(String(program.terms.months));
  const [cookieDays, setCookieDays] = useState(String(program.cookieDays));
  const [holdDays, setHoldDays] = useState(String(program.holdDays));
  const [minPayout, setMinPayout] = useState(centsToInput(program.minPayoutCents));
  const [payoutMethods, setPayoutMethods] = useState(program.payoutMethods.join("\n"));
  const [termsText, setTermsText] = useState(program.termsText);
  const preview = termsPreview(type, value, recurring, months);

  const row = (title: string, desc: string, control: React.ReactNode) => (
    <div className="flex items-start gap-4 py-3.5 first:pt-0">
      <div className="min-w-0 flex-1">
        <p className="text-[0.84375rem] font-medium text-stone-900">{title}</p>
        <p className="mt-0.5 text-[0.78125rem] text-stone-500">{desc}</p>
      </div>
      {control}
    </div>
  );

  return (
    <AdminForm
      action={saveProgram}
      className="space-y-6"
      fields={{
        enabled: enabled ? "on" : "",
        applicationsOpen: applicationsOpen ? "on" : "",
        autoApprove: autoApprove ? "on" : "",
        type,
        value,
        recurring,
        months,
        cookieDays,
        holdDays,
        minPayout,
        payoutMethods,
        termsText,
      }}
    >
      <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="divide-y divide-stone-100">
          {row("Program on", "When off, links still redirect but no clicks, sign-ups or commissions are tracked.", <Toggle checked={enabled} onChange={setEnabled} label="Program on" />)}
          {row(
            "Accept applications",
            "Signed-in users can apply from the affiliate page. You approve or reject each one. When off, only people you add can join.",
            <Toggle checked={applicationsOpen} onChange={setApplicationsOpen} label="Accept applications" />
          )}
          {row(
            "Approve commissions automatically",
            "When the hold period ends, commissions become ready to pay on their own. When off, you approve each one.",
            <Toggle checked={autoApprove} onChange={setAutoApprove} label="Approve commissions automatically" />
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div>
          <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">Default commission</h2>
          <p className="mt-0.5 text-[0.78125rem] text-stone-500">Used for every affiliate unless you give them custom terms. Changes apply to future sales only.</p>
        </div>
        <TermsFields {...{ type, setType, value, setValue, recurring, setRecurring, months, setMonths }} />
        {preview && <p className="rounded-lg bg-ink-50 px-3 py-2 text-[0.78125rem] text-ink-900">Affiliates earn {preview}.</p>}
      </section>

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">Tracking and payouts</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Cookie length (days)" hint="How long after a click a sign-up still counts.">
            <input type="number" min={1} max={365} value={cookieDays} onChange={(e) => setCookieDays(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Hold period (days)" hint="Time to catch refunds before money can be paid.">
            <input type="number" min={0} max={180} value={holdDays} onChange={(e) => setHoldDays(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Minimum payout (USD)">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.84375rem] text-stone-400">$</span>
              <input value={minPayout} onChange={(e) => setMinPayout(e.target.value)} inputMode="decimal" className={`${inputClass} pl-7`} />
            </div>
          </Field>
        </div>
        <Field label="Payout methods" hint="One per line. Affiliates pick one and enter their details.">
          <textarea value={payoutMethods} onChange={(e) => setPayoutMethods(e.target.value)} rows={3} className={inputClass} />
        </Field>
        <Field label="Program terms" hint="Shown to affiliates and applicants.">
          <textarea value={termsText} onChange={(e) => setTermsText(e.target.value)} rows={5} maxLength={4000} className={inputClass} />
        </Field>
      </section>

      <div className="flex justify-end">
        <SubmitButton>Save program settings</SubmitButton>
      </div>
    </AdminForm>
  );
}

// ── Affiliates ──────────────────────────────────────────────────────────────

export function AddAffiliateForm() {
  return (
    <AdminForm action={addAffiliate} className="flex flex-wrap items-center gap-2">
      <input name="email" type="email" required placeholder="Their account email" aria-label="Email of the person to add" className={`${inputClass} w-64`} />
      <SubmitButton size="md">
        <UserPlus size={14} /> Add affiliate
      </SubmitButton>
    </AdminForm>
  );
}

export function TermsForm({
  affiliateId,
  custom: initialCustom,
  terms,
  programTerms,
  adminNote: initialNote,
  payoutMethod: initialMethod,
  payoutDetails: initialDetails,
  payoutMethods,
}: {
  affiliateId: string;
  custom: boolean;
  terms: CommissionTerms;
  programTerms: CommissionTerms;
  adminNote: string;
  payoutMethod: string;
  payoutDetails: string;
  payoutMethods: string[];
}) {
  const [custom, setCustom] = useState(initialCustom);
  const start = initialCustom ? terms : programTerms;
  const [type, setType] = useState<CommissionType>(start.type);
  const [value, setValue] = useState(start.type === "percent" ? String(start.value / 100) : centsToInput(start.value));
  const [recurring, setRecurring] = useState<RecurringMode>(start.recurring);
  const [months, setMonths] = useState(String(start.months));
  const [adminNote, setAdminNote] = useState(initialNote);
  const [payoutMethod, setPayoutMethod] = useState(initialMethod);
  const [payoutDetails, setPayoutDetails] = useState(initialDetails);
  const preview = custom ? termsPreview(type, value, recurring, months) : termsLabel(programTerms);
  const methods = initialMethod && !payoutMethods.includes(initialMethod) ? [initialMethod, ...payoutMethods] : payoutMethods;

  return (
    <AdminForm
      action={saveAffiliateTerms}
      className="space-y-4"
      fields={{
        affiliateId,
        customTerms: custom ? "on" : "",
        type,
        value,
        recurring,
        months,
        adminNote,
        payoutMethod,
        payoutDetails,
      }}
    >
      <label className="flex items-center gap-3 text-[0.84375rem] text-stone-800">
        <Toggle checked={custom} onChange={setCustom} label="Custom commission for this affiliate" />
        Custom commission for this affiliate
      </label>
      {custom && <TermsFields {...{ type, setType, value, setValue, recurring, setRecurring, months, setMonths }} />}
      {preview && (
        <p className="rounded-lg bg-ink-50 px-3 py-2 text-[0.78125rem] text-ink-900">
          Earns {preview}
          {!custom && " (program default)"}.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Payout method">
          <select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)} className={inputClass}>
            <option value="">Not set</option>
            {methods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Payout details">
          <input value={payoutDetails} onChange={(e) => setPayoutDetails(e.target.value)} maxLength={1000} placeholder="Email, account or wallet" className={inputClass} />
        </Field>
      </div>
      <Field label="Private note (only admins see this)">
        <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} rows={2} maxLength={2000} className={inputClass} />
      </Field>
      <div className="flex justify-end">
        <SubmitButton>Save</SubmitButton>
      </div>
    </AdminForm>
  );
}

export function AdjustmentForm({ affiliateId }: { affiliateId: string }) {
  return (
    <AdminForm action={addAdjustment} fields={{ affiliateId }} className="grid gap-3 sm:grid-cols-[120px_1fr_auto] sm:items-end">
      <Field label="Amount (USD)">
        <input name="amount" required inputMode="decimal" placeholder="25 or -10" className={inputClass} />
      </Field>
      <Field label="Reason (the affiliate sees this)">
        <input name="note" required maxLength={300} placeholder="e.g. Launch bonus" className={inputClass} />
      </Field>
      <SubmitButton variant="secondary">Add</SubmitButton>
    </AdminForm>
  );
}

export function AdminLinkForm({ affiliateId }: { affiliateId: string }) {
  return (
    <AdminForm action={adminCreateLink} fields={{ affiliateId }} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <Field label="Link name">
        <input name="code" required maxLength={32} placeholder="e.g. youtube" className={`${inputClass} font-mono text-[0.78125rem]`} />
      </Field>
      <Field label="Label">
        <input name="label" maxLength={60} placeholder="optional" className={inputClass} />
      </Field>
      <Field label="Sends to">
        <select name="destination" defaultValue="/" className={inputClass}>
          {DESTINATIONS.map((d) => (
            <option key={d.path} value={d.path}>
              {d.label}
            </option>
          ))}
        </select>
      </Field>
      <SubmitButton variant="secondary">Create link</SubmitButton>
    </AdminForm>
  );
}

export function PayNowForm({ affiliateId, balanceCents }: { affiliateId: string; balanceCents: number }) {
  return (
    <AdminForm action={payNow} fields={{ affiliateId }} className="flex flex-wrap items-end gap-2">
      <Field label="Transaction reference (optional)">
        <input name="reference" maxLength={200} placeholder="PayPal / bank / tx id" className={`${inputClass} w-56`} />
      </Field>
      <SubmitButton disabled={balanceCents <= 0}>Record payment of {money(Math.max(0, balanceCents))}</SubmitButton>
    </AdminForm>
  );
}

/** Mark a payout request as paid (with the transfer reference), or reject it with a reason. */
export function PayoutProcessForm({ payoutId }: { payoutId: string }) {
  const [rejecting, setRejecting] = useState(false);
  if (rejecting) {
    return (
      <AdminForm action={rejectPayout} fields={{ payoutId }} className="flex flex-wrap items-center gap-2">
        <input name="note" required maxLength={500} placeholder="Reason (the affiliate sees this)" aria-label="Reason" className={`${inputClass} w-64`} />
        <SubmitButton variant="danger" size="sm">
          Reject
        </SubmitButton>
        <button type="button" onClick={() => setRejecting(false)} className={buttonClass("ghost", "sm")}>
          Cancel
        </button>
      </AdminForm>
    );
  }
  return (
    <AdminForm action={markPayoutPaid} fields={{ payoutId }} className="flex flex-wrap items-center gap-2">
      <input name="reference" maxLength={200} placeholder="Transfer reference" aria-label="Transfer reference" className={`${inputClass} w-48 py-1.5 text-[0.8125rem]`} />
      <SubmitButton size="sm">Mark paid</SubmitButton>
      <button type="button" onClick={() => setRejecting(true)} className={buttonClass("ghost", "sm")}>
        Reject
      </button>
    </AdminForm>
  );
}

export function ReferrerForm({ userId, current }: { userId: string; current: string }) {
  return (
    <AdminForm action={setReferrer} fields={{ userId }} className="flex flex-wrap items-end gap-2">
      <Field label="Affiliate link name or email" hint="Leave empty to remove the credit. Only future payments are affected.">
        <input name="affiliate" defaultValue={current} maxLength={254} placeholder="e.g. johnsmith" className={`${inputClass} w-64`} />
      </Field>
      <SubmitButton variant="secondary">Save</SubmitButton>
    </AdminForm>
  );
}
