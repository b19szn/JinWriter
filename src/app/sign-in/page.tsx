"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/brand/Logo";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, Eye, EyeOff, ShieldCheck, Check, Sparkles } from "lucide-react";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("shezanmahmud2003@gmail.com");
  const [password, setPassword] = useState("••••••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      router.push("/dashboard");
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-white to-stone-50 text-stone-900 flex flex-col justify-between selection:bg-ink-700 selection:text-white">
      {/* Announcement Banner */}
      <div className="flex items-center justify-center gap-3 border-b border-stone-200 bg-stone-100 px-4 py-2 text-[12px]">
        <Sparkles size={13} className="text-stone-900 flex-shrink-0" />
        <span className="text-stone-900 font-medium">
          Jin 5.2 Mini & Pro are live — 100% Turnitin & GPTZero bypass rate
        </span>
        <a
          href="/#features"
          className="font-semibold text-stone-900 underline underline-offset-2 hover:text-black transition-colors hidden sm:inline"
        >
          View Changelog
        </a>
      </div>

      {/* Top Header */}
      <header className="flex items-center justify-between px-6 py-4 lg:px-10 border-b border-stone-200/80 bg-white/90 backdrop-blur-xl">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            window.location.href = "/";
          }}
          className="flex items-center gap-3 cursor-pointer hover:opacity-90 transition-opacity"
          title="Refresh Homepage"
        >
          <Logo />
        </a>

        <div className="flex items-center gap-3 text-[13px]">
          <span className="text-stone-500 hidden sm:inline">Don't have an account?</span>
          <Link
            href="/sign-up"
            className="rounded-full bg-ink-700 hover:bg-ink-800 px-4 py-2 text-[13.5px] font-bold text-white transition-all shadow-sm"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="flex-1 flex items-center justify-center p-6 py-12 relative">
        <div className="w-full max-w-md space-y-6 relative z-10">
          {/* Heading */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 px-3.5 py-1.5 text-[11.5px] font-bold text-stone-900 shadow-xs">
              <ShieldCheck size={14} className="text-stone-900" />
              <span>SECURE SIGN IN</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
              Welcome back to JinWriter
            </h1>
            <p className="text-[14px] text-stone-600">
              Sign in to access your Humanizer Studio, Voice DNA & AI Detector.
            </p>
          </div>

          {/* Form Card */}
          <div className="rounded-lg border border-stone-200 bg-white p-6 sm:p-8 shadow-xl shadow-stone-900/5 space-y-5">
            {/* Social Logins */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="flex items-center justify-center gap-2 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 hover:border-stone-300 py-2.5 text-[12.5px] font-bold text-stone-800 transition-all shadow-xs"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Google
              </button>

              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="flex items-center justify-center gap-2 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 hover:border-stone-300 py-2.5 text-[12.5px] font-bold text-stone-800 transition-all shadow-xs"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                GitHub
              </button>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-stone-200" />
              <span className="absolute bg-white px-3 text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                Or with email
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-bold text-stone-700">Email address</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-3.5 text-stone-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-stone-200 bg-stone-50/60 hover:bg-white focus:bg-white pl-10 pr-4 py-2.5 text-[13.5px] text-stone-900 placeholder-stone-400 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none transition-all shadow-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[12.5px] font-bold text-stone-700">Password</label>
                  <a href="#" className="text-[11.5px] font-semibold text-stone-600 hover:text-stone-900 hover:underline">
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-3.5 text-stone-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-stone-200 bg-stone-50/60 hover:bg-white focus:bg-white pl-10 pr-10 py-2.5 text-[13.5px] text-stone-900 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none transition-all shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRememberMe(!rememberMe)}
                  className={`flex h-4 w-4 items-center justify-center rounded border transition-colors cursor-pointer ${
                    rememberMe ? "border-stone-900 bg-ink-700 text-white" : "border-stone-300 bg-white"
                  }`}
                >
                  {rememberMe && <Check size={12} strokeWidth={3} />}
                </button>
                <span className="text-[12px] text-stone-600">Remember me on this device</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-hover mt-2 w-full rounded-full bg-ink-700 hover:bg-ink-800 py-3 text-[14px] font-bold text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Trust points */}
          <div className="flex items-center justify-center gap-6 text-[12px] text-stone-500 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Check size={13} className="text-emerald-600" /> 256-Bit SSL
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={13} className="text-emerald-600" /> Instant Access
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={13} className="text-emerald-600" /> Zero Logs
            </span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-5 text-center text-[12px] text-stone-500 border-t border-stone-200/80 bg-white/50">
        © 2026 JinWriter AI • Protected by 256-Bit SSL Encryption
      </footer>
    </div>
  );
}
