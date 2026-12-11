"use client";

import {
  createContext,
  useActionState,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, AlertCircle, Loader2, X } from "lucide-react";
import type { ActionResult } from "@/app/actions/admin";

type ServerAction = (prev: ActionResult | undefined, form: FormData) => Promise<ActionResult>;

// ── Toasts ──────────────────────────────────────────────────────────────────

interface Toast extends ActionResult {
  id: number;
}
const ToastContext = createContext<(r: ActionResult) => void>(() => {});

export function AdminToaster({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (r: ActionResult) => {
      const id = ++nextId.current;
      setToasts((t) => [...t.slice(-3), { ...r, id }]);
      setTimeout(() => dismiss(id), r.ok ? 4000 : 7000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.ok ? "status" : "alert"}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-lg border border-stone-200 bg-white px-4 py-3 text-[0.84375rem] text-stone-800 shadow-[0_12px_32px_-12px_rgba(28,25,23,0.35)] animate-fade-in"
          >
            {t.ok ? (
              <CheckCircle2 size={17} className="mt-px shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <AlertCircle size={17} className="mt-px shrink-0 text-rose-600" aria-hidden="true" />
            )}
            <p className="flex-1 leading-snug">{t.message}</p>
            <button onClick={() => dismiss(t.id)} className="text-stone-400 hover:text-stone-700" aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Runs a server action via useActionState and shows its result as a toast. The toast is
 * raised from the action call itself (not an effect), so it still shows when the action
 * removes the button that triggered it, e.g. signing out a session row.
 */
function useToastAction(action: ServerAction, onResult?: (r: ActionResult) => void) {
  const toast = useContext(ToastContext);
  const onResultRef = useRef(onResult);
  useEffect(() => {
    onResultRef.current = onResult;
  });
  const [, formAction, pending] = useActionState(async (prev: ActionResult | undefined, form: FormData) => {
    const result = await action(prev, form);
    toast(result);
    onResultRef.current?.(result);
    return result;
  }, undefined);
  return [formAction, pending] as const;
}

// ── Buttons ─────────────────────────────────────────────────────────────────

const VARIANTS = {
  primary: "bg-ink-700 text-white hover:bg-ink-800 border-transparent",
  secondary: "bg-white text-stone-800 border-stone-300 hover:bg-stone-50",
  danger: "bg-rose-600 text-white hover:bg-rose-700 border-transparent",
  "danger-outline": "bg-white text-rose-700 border-rose-200 hover:bg-rose-50",
  ghost: "bg-transparent text-stone-600 border-transparent hover:bg-stone-100 hover:text-stone-900",
} as const;
export type ButtonVariant = keyof typeof VARIANTS;

export const buttonClass = (variant: ButtonVariant = "secondary", size: "sm" | "md" = "md") =>
  `inline-flex items-center justify-center gap-1.5 rounded-lg border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    size === "sm" ? "h-8 px-3 text-[0.78125rem]" : "h-9 px-4 text-[0.84375rem]"
  } ${VARIANTS[variant]}`;

export function SubmitButton({
  children,
  variant = "primary",
  size = "md",
  disabled,
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className={buttonClass(variant, size)}>
      {pending && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

function HiddenFields({ fields }: { fields?: Record<string, string> }) {
  return (
    <>
      {Object.entries(fields ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
    </>
  );
}

// ── Forms ───────────────────────────────────────────────────────────────────

/** A form bound to an admin server action; results show as toasts. */
export function AdminForm({
  action,
  fields,
  children,
  className,
  onSuccess,
}: {
  action: ServerAction;
  fields?: Record<string, string>;
  children: React.ReactNode;
  className?: string;
  onSuccess?: () => void;
}) {
  const [formAction] = useToastAction(action, (r) => {
    if (r.ok) onSuccess?.();
  });
  return (
    <form action={formAction} className={className}>
      <HiddenFields fields={fields} />
      {children}
    </form>
  );
}

/** A one-click action button (optionally behind a confirmation dialog). */
export function ActionButton({
  action,
  fields,
  children,
  variant = "secondary",
  size = "md",
  confirm,
}: {
  action: ServerAction;
  fields?: Record<string, string>;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  confirm?: {
    title: string;
    body: React.ReactNode;
    confirmLabel: string;
    danger?: boolean;
    /** If set, the admin must type this exact text (sent as the "confirm" field). */
    typeToConfirm?: string;
  };
}) {
  const [open, setOpen] = useState(false);
  const [formAction, pending] = useToastAction(action, (r) => {
    if (r.ok) setOpen(false);
  });

  if (!confirm) {
    return (
      <form action={formAction}>
        <HiddenFields fields={fields} />
        <SubmitButton variant={variant} size={size}>
          {children}
        </SubmitButton>
      </form>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass(variant, size)}>
        {children}
      </button>
      {open && (
        <ConfirmDialog
          {...confirm}
          pending={pending}
          onClose={() => setOpen(false)}
          formAction={formAction}
          fields={fields}
        />
      )}
    </>
  );
}

function ConfirmDialog({
  title,
  body,
  confirmLabel,
  danger,
  typeToConfirm,
  pending,
  onClose,
  formAction,
  fields,
}: {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  typeToConfirm?: string;
  pending: boolean;
  onClose: () => void;
  formAction: (form: FormData) => void;
  fields?: Record<string, string>;
}) {
  const titleId = useId();
  const [typed, setTyped] = useState("");
  const matches = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm.toLowerCase();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, pending]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 cursor-default bg-stone-900/30 backdrop-blur-[1px]"
        onClick={() => !pending && onClose()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-2xl animate-fade-in"
      >
        <h2 id={titleId} className="font-sans text-[1.0625rem] font-semibold tracking-normal text-stone-900">
          {title}
        </h2>
        <div className="mt-2 text-[0.84375rem] leading-relaxed text-stone-600">{body}</div>
        <form action={formAction} className="mt-5">
          <HiddenFields fields={fields} />
          {typeToConfirm && (
            <label className="mb-5 block">
              <span className="mb-1.5 block text-[0.78125rem] text-stone-600">
                Type <span className="font-mono font-medium text-stone-900">{typeToConfirm}</span> to confirm
              </span>
              <input
                name="confirm"
                autoFocus
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                className={inputClass}
              />
            </label>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={pending} className={buttonClass("secondary")}>
              Cancel
            </button>
            <SubmitButton variant={danger ? "danger" : "primary"} disabled={!matches}>
              {confirmLabel}
            </SubmitButton>
          </div>
        </form>
      </div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-[0.875rem] text-stone-900 placeholder:text-stone-400 focus:border-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-100 transition";
