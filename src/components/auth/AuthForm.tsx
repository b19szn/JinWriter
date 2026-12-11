"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { signIn, signUp, type AuthFormState } from "@/app/actions/auth";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  next?: string;
  /** Show "Continue with Google" above the form. */
  google?: boolean;
  /** An error passed in the URL, e.g. from the Google sign-in callback. */
  initialError?: string;
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

const inputCls =
  "w-full rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-[0.90625rem] text-stone-900 placeholder:text-stone-400 focus:border-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-100 transition";

export default function AuthForm({ mode, next, google, initialError }: AuthFormProps) {
  const isSignUp = mode === "sign-up";
  const [state, action, pending] = useActionState<AuthFormState | undefined, FormData>(
    isSignUp ? signUp : signIn,
    undefined
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form
      action={action}
      className="w-full max-w-sm space-y-4 rounded-lg border border-stone-200 bg-white p-6 sm:p-7 shadow-[0_1px_0_var(--color-stone-200),0_20px_40px_-28px_rgba(28,25,23,0.25)]"
    >
      {next && <input type="hidden" name="next" value={next} />}

      {google && (
        <>
          <a
            href={`/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            className="flex w-full items-center justify-center gap-2.5 rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-[0.90625rem] font-medium text-stone-800 transition hover:bg-stone-50"
          >
            <GoogleIcon />
            {isSignUp ? "Sign up with Google" : "Continue with Google"}
          </a>
          <div className="flex items-center gap-3 text-[0.75rem] text-stone-400">
            <span className="h-px flex-1 bg-stone-200" />
            or use your email
            <span className="h-px flex-1 bg-stone-200" />
          </div>
        </>
      )}

      {isSignUp && (
        <label className="block">
          <span className="mb-1.5 block text-[0.8125rem] font-medium text-stone-700">Name</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            defaultValue={state?.name}
            placeholder="Your name"
            className={inputCls}
          />
        </label>
      )}

      <label className="block">
        <span className="mb-1.5 block text-[0.8125rem] font-medium text-stone-700">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.email}
          placeholder="you@example.com"
          className={inputCls}
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[0.8125rem] font-medium text-stone-700">Password</span>
        <span className="relative block">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            required
            minLength={isSignUp ? 8 : undefined}
            placeholder={isSignUp ? "At least 8 characters" : "Your password"}
            className={`${inputCls} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-stone-400 hover:text-stone-700"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </span>
      </label>

      {(state?.error ?? initialError) && (
        <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-[0.8125rem] text-rose-700">
          {state?.error ?? initialError}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink-700 hover:bg-ink-800 py-3 text-[0.90625rem] font-semibold text-white transition-colors disabled:opacity-60"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        {isSignUp ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
