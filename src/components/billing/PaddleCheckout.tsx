"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2 } from "lucide-react";
import { btn } from "./forms";

interface PaddleGlobal {
  Environment: { set: (env: "sandbox" | "production") => void };
  Initialize: (o: { token: string; eventCallback?: (e: { name?: string }) => void }) => void;
  Checkout: {
    open: (o: {
      transactionId: string;
      customer?: { email: string };
      settings?: { successUrl?: string; displayMode?: "overlay"; theme?: "light" };
    }) => void;
  };
}
declare global {
  interface Window {
    Paddle?: PaddleGlobal;
    __jwPaddleReady?: boolean;
  }
}

const SCRIPT = "https://cdn.paddle.com/paddle/v2/paddle.js";

function loadPaddle(): Promise<PaddleGlobal> {
  return new Promise((resolve, reject) => {
    if (window.Paddle) return resolve(window.Paddle);
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    if (!s) {
      s = document.createElement("script");
      s.src = SCRIPT;
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", () => (window.Paddle ? resolve(window.Paddle) : reject(new Error("Paddle failed to load"))));
    s.addEventListener("error", () => reject(new Error("Paddle failed to load")));
  });
}

/** Opens Paddle's overlay checkout for a transaction we created on the server. */
export default function PaddleCheckout({
  transactionId,
  clientToken,
  sandbox,
  email,
  successUrl,
}: {
  transactionId: string;
  clientToken: string;
  sandbox: boolean;
  email: string;
  successUrl: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const opened = useRef(false);

  const open = useCallback(async () => {
    try {
      const Paddle = await loadPaddle();
      if (!window.__jwPaddleReady) {
        if (sandbox) Paddle.Environment.set("sandbox");
        Paddle.Initialize({
          token: clientToken,
          eventCallback: (e) => {
            if (e.name === "checkout.completed") setTimeout(() => router.refresh(), 2500);
          },
        });
        window.__jwPaddleReady = true;
      }
      Paddle.Checkout.open({ transactionId, customer: { email }, settings: { successUrl, displayMode: "overlay", theme: "light" } });
      setState("ready");
    } catch {
      setState("error");
    }
  }, [clientToken, sandbox, transactionId, email, successUrl, router]);

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void open();
  }, [open]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => void open()} className={btn("primary")}>
        {state === "loading" ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <ExternalLink size={15} aria-hidden="true" />}
        Open secure checkout
      </button>
      {state === "error" && (
        <p className="text-[0.8125rem] text-rose-700">The Paddle checkout couldn&apos;t load. Check your connection or ad blocker and try again.</p>
      )}
    </div>
  );
}
