"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { FormState } from "@/app/actions/billing";

type Action = (prev: FormState | undefined, form: FormData) => Promise<FormState>;

const VARIANTS = {
  primary: "bg-ink-700 text-white hover:bg-ink-800 border-transparent shadow-sm",
  secondary: "bg-white text-stone-800 border-stone-300 hover:bg-stone-50",
  danger: "bg-white text-rose-700 border-rose-200 hover:bg-rose-50",
} as const;

export const btn = (variant: keyof typeof VARIANTS = "primary", full = false) =>
  `inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-[0.84375rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
    full ? "w-full" : ""
  } ${VARIANTS[variant]}`;

export const field =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-[0.875rem] text-stone-900 placeholder:text-stone-400 focus:border-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-200";

export function Submit({
  children,
  variant = "primary",
  full,
  disabled,
  pendingText,
}: {
  children: React.ReactNode;
  variant?: keyof typeof VARIANTS;
  full?: boolean;
  disabled?: boolean;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className={btn(variant, full)}>
      {pending && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

export function Notice({ state }: { state?: FormState }) {
  if (!state?.message) return null;
  return (
    <p
      key={state.at}
      role={state.ok ? "status" : "alert"}
      className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[0.8125rem] leading-snug animate-fade-in ${
        state.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"
      }`}
    >
      {state.ok ? (
        <CheckCircle2 size={16} className="mt-px shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle size={16} className="mt-px shrink-0" aria-hidden="true" />
      )}
      <span>{state.message}</span>
    </p>
  );
}

/** A form bound to a billing server action, with the result shown inline. */
export function ActionForm({
  action,
  hidden,
  children,
  className = "space-y-3",
}: {
  action: Action;
  hidden?: Record<string, string>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
      <Notice state={state} />
    </form>
  );
}
