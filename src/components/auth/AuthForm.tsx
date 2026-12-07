"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { signIn, signUp, type AuthFormState } from "@/app/actions/auth";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  next?: string;
}

const inputCls =
  "w-full rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-[14.5px] text-stone-900 placeholder:text-stone-400 focus:border-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-100 transition";

export default function AuthForm({ mode, next }: AuthFormProps) {
  const isSignUp = mode === "sign-up";
  const [state, action, pending] = useActionState<AuthFormState | undefined, FormData>(
    isSignUp ? signUp : signIn,
    undefined
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form
      action={action}
      className="w-full max-w-sm space-y-4 rounded-lg border border-stone-200 bg-white p-6 sm:p-7 shadow-[0_1px_0_#e7e5e4,0_20px_40px_-28px_rgba(28,25,23,0.25)]"
    >
      {next && <input type="hidden" name="next" value={next} />}

      {isSignUp && (
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-stone-700">Name</span>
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
        <span className="mb-1.5 block text-[13px] font-medium text-stone-700">Email</span>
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
        <span className="mb-1.5 block text-[13px] font-medium text-stone-700">Password</span>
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

      {state?.error && (
        <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink-700 hover:bg-ink-800 py-3 text-[14.5px] font-semibold text-white transition-colors disabled:opacity-60"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        {isSignUp ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
