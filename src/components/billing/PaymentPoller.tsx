"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

/**
 * Asks the server every few seconds whether the payment has gone through (the server
 * checks the provider or blockchain), and refreshes the page when the status changes.
 */
export default function PaymentPoller({
  paymentId,
  status,
  everyMs = 8000,
  label = "Checking for your payment",
}: {
  paymentId: string;
  status: string;
  everyMs?: number;
  label?: string;
}) {
  const router = useRouter();
  const [checks, setChecks] = useState(0);
  const started = useRef(0);

  useEffect(() => {
    started.current = Date.now();
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (stop) return;
      if (Date.now() - started.current > 45 * 60 * 1000) return; // give up after 45 min; reload to resume
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch(`/api/billing/payments/${paymentId}`, { cache: "no-store" });
          if (res.ok) {
            const data = (await res.json()) as { status: string };
            setChecks((n) => n + 1);
            if (data.status !== status) {
              router.refresh();
              return;
            }
          }
        } catch {}
      }
      timer = setTimeout(tick, everyMs);
    };
    timer = setTimeout(tick, 1500);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [paymentId, status, everyMs, router]);

  return (
    <p className="flex items-center gap-2 text-[0.78125rem] text-stone-500" aria-live="polite">
      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
      {label}
      {checks > 0 && <span className="text-stone-400">· checked {checks} time{checks === 1 ? "" : "s"}</span>}
    </p>
  );
}
