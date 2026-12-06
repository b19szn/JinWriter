"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/brand/Logo";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight, Lock, Mail, User, ShieldCheck, Check, Zap } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<"free" | "pro">("free");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      router.push("/dashboard");
    }, 1000);
  };

  const getPasswordStrength = () => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 8) score += 40;
    if (/[A-Z]/.test(password)) score += 30;
    if (/[0-9]/.test(password)) score += 30;
    return score;
  };

  const strength = getPasswordStrength();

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
          <span className="text-stone-500 hidden sm:inline">Already have an account?</span>
          <Link
            href="/sign-in"
            className="rounded-md border border-stone-200 bg-white hover:bg-stone-50 px-4 py-2 text-[13.5px] font-semibold text-stone-800 hover:text-stone-900 transition-all shadow-xs"
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="flex-1 flex items-center justify-center p-6 py-12 relative">
        <div className="w-full max-w-md space-y-6 relative z-10">
          {/* Heading */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 px-3.5 py-1.5 text-[11.5px] font-bold text-stone-900 shadow-xs">
              <Sparkles size={14} className="text-stone-900" />
              <span>START FREE • NO CREDIT CARD NEEDED</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
              Get Started with JinWriter
            </h1>
            <p className="text-[14px] text-stone-600">
              Create your account to start humanizing AI text and bypassing Turnitin.
            </p>
          </div>

          {/* Form Card */}
          <div className="rounded-lg border border-stone-200 bg-white p-6 sm:p-8 shadow-xl shadow-stone-900/5 space-y-5">
            {/* Plan Tier Selector */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-md bg-stone-100 border border-stone-200">
              <button
                type="button"
                onClick={() => setSelectedPlan("free")}
                className={`rounded-lg py-2 text-[12.5px] font-bold transition-all cursor-pointer ${
                  selectedPlan === "free"
                    ? "bg-white text-stone-900 shadow-xs border border-stone-200/80"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                Free Plan ($0/mo)
              </button>
              <button
                type="button"
                onClick={() => setSelectedPlan("pro")}
                className={`rounded-lg py-2 text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  selectedPlan === "pro"
                    ? "bg-ink-700 text-white shadow-xs"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                <Zap size={13} className={selectedPlan === "pro" ? "text-amber-300" : "text-amber-500"} />
                Pro Trial (30-Day)
              </button>
            </div>

            {/* Social Sign Up */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="flex items-center justify-center gap-2 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 hover:border-stone-300 py-2.5 text-[12.5px] font-bold text-stone-800 transition-all shadow-xs cursor-pointer"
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
                className="flex items-center justify-center gap-2 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 hover:border-stone-300 py-2.5 text-[12.5px] font-bold text-stone-800 transition-all shadow-xs cursor-pointer"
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
                <label className="text-[12.5px] font-bold text-stone-700">Full Name</label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-3.5 text-stone-400" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shezan Mahmud"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-md border border-stone-200 bg-stone-50/60 hover:bg-white focus:bg-white pl-10 pr-4 py-2.5 text-[13.5px] text-stone-900 placeholder-stone-400 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none transition-all shadow-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[12.5px] font-bold text-stone-700">Work / Academic Email</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-3.5 text-stone-400" />
                  <input
                    type="email"
                    required
                    placeholder="you@university.edu or name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-stone-200 bg-stone-50/60 hover:bg-white focus:bg-white pl-10 pr-4 py-2.5 text-[13.5px] text-stone-900 placeholder-stone-400 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none transition-all shadow-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[12.5px] font-bold text-stone-700">Create Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-3.5 text-stone-400" />
                  <input
                    type="password"
                    required
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-stone-200 bg-stone-50/60 hover:bg-white focus:bg-white pl-10 pr-4 py-2.5 text-[13.5px] text-stone-900 placeholder-stone-400 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none transition-all shadow-xs"
                  />
                </div>

                {/* Password strength indicator */}
                {password && (
                  <div className="space-y-1 pt-1.5">
                    <div className="flex h-1.5 w-full rounded-full bg-stone-100 overflow-hidden border border-stone-200">
                      <div
                        className={`h-full transition-all duration-300 ${
                          strength < 40 ? "w-1/3 bg-rose-500" : strength < 80 ? "w-2/3 bg-amber-500" : "w-full bg-emerald-500"
                        }`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-stone-500 block">
                      {strength < 40 ? "Weak password" : strength < 80 ? "Medium password" : "Strong password ✓"}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-hover mt-2 w-full rounded-full bg-ink-700 hover:bg-ink-800 py-3 text-[14px] font-bold text-white shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create Free Account
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Trust points */}
          <div className="flex items-center justify-center gap-6 text-[12px] text-stone-500 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Check size={13} className="text-emerald-600" /> Free Plan Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={13} className="text-emerald-600" /> No Card Required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={13} className="text-emerald-600" /> Works Instantly
            </span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-5 text-center text-[12px] text-stone-500 border-t border-stone-200/80 bg-white/50">
        By creating an account, you agree to JinWriter's{" "}
        <a href="#" className="underline hover:text-stone-800">Terms of Service</a> and{" "}
        <a href="#" className="underline hover:text-stone-800">Privacy Policy</a>.
      </footer>
    </div>
  );
}
