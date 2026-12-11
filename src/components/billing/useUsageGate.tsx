"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, X } from "lucide-react";
import { consumeUsage, type UsageResult } from "@/app/actions/usage";
import type { UsageKind } from "@/lib/billing/shared";

/**
 * Checks (and counts) one use of a tool against the user's plan before running it.
 * `gate()` resolves to true when the tool may run; otherwise `notice` explains why.
 */
export function useUsageGate() {
  const router = useRouter();
  const [blocked, setBlocked] = useState<UsageResult | null>(null);
  const [, startTransition] = useTransition();

  const gate = useCallback(
    async (kind: UsageKind, text: string): Promise<boolean> => {
      let r: UsageResult;
      try {
        r = await consumeUsage(kind, text);
      } catch {
        setBlocked({ ok: false, message: "Couldn't check your plan limits. Please try again.", used: 0, limit: 0, planName: "", upgrade: false });
        return false;
      }
      if (!r.ok) {
        setBlocked(r);
        return false;
      }
      setBlocked(null);
      startTransition(() => router.refresh()); // update the usage counter in the header
      return true;
    },
    [router]
  );

  const notice = blocked ? (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[0.84375rem] text-amber-950 animate-fade-in">
      <AlertTriangle size={17} className="mt-px shrink-0 text-amber-600" aria-hidden="true" />
      <p className="flex-1 leading-snug">
        {blocked.message}{" "}
        {blocked.upgrade && (
          <Link href="/dashboard/billing#plans" className="font-semibold text-ink-700 underline underline-offset-2 hover:text-ink-800">
            Upgrade your plan
          </Link>
        )}
      </p>
      <button type="button" onClick={() => setBlocked(null)} className="text-amber-700 hover:text-amber-950" aria-label="Dismiss">
        <X size={15} />
      </button>
    </div>
  ) : null;

  return { gate, notice };
}
