"use client";

import { useSyncExternalStore } from "react";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import type { AnnouncementTone } from "@/lib/settings-shared";

const STYLES: Record<AnnouncementTone, { box: string; Icon: typeof Info }> = {
  info: { box: "border-ink-200 bg-ink-50 text-ink-900", Icon: Info },
  success: { box: "border-emerald-200 bg-emerald-50 text-emerald-900", Icon: CheckCircle2 },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-900", Icon: AlertTriangle },
};

// Dismissals live in localStorage; listeners let every banner on the page update together.
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readDismissed = (key: string) => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false; // storage blocked (private mode etc.): just show the banner
  }
};

/** Dashboard-wide announcement. Dismissal is remembered per message, so a new message shows again. */
export default function AnnouncementBanner({ text, tone }: { text: string; tone: AnnouncementTone }) {
  const storageKey = `jw-announcement-dismissed:${text}`;
  // On the server we don't know yet, so render nothing (avoids a flash for people who dismissed it).
  const dismissed = useSyncExternalStore(subscribe, () => readDismissed(storageKey), () => true);
  const dismiss = () => {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {}
    listeners.forEach((l) => l());
  };

  if (dismissed) return null;
  const { box, Icon } = STYLES[tone];

  return (
    <div role="status" className={`flex items-center gap-3 border-b px-4 py-2.5 text-[0.84375rem] ${box}`}>
      <div className="mx-auto flex max-w-4xl flex-1 items-center gap-2.5">
        <Icon size={16} className="shrink-0" aria-hidden="true" />
        <p className="flex-1 leading-snug">{text}</p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="shrink-0 rounded-md p-1 opacity-60 hover:bg-black/5 hover:opacity-100"
        aria-label="Dismiss announcement"
      >
        <X size={15} />
      </button>
    </div>
  );
}
