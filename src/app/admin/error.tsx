"use client";

import { AlertTriangle } from "lucide-react";
import { buttonClass } from "@/components/admin/actions-ui";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
        <AlertTriangle size={22} />
      </span>
      <h1 className="mt-5 text-[1.5rem] font-medium text-stone-900">This page couldn&apos;t load</h1>
      <p className="mt-2 max-w-md text-[0.875rem] leading-relaxed text-stone-500">
        Usually this means the database is unreachable or hasn&apos;t been set up. Check that DATABASE_URL is set and run{" "}
        <code className="rounded bg-stone-100 px-1 py-0.5 text-[0.78125rem]">npm run db:setup</code>.
      </p>
      {error.digest && <p className="mt-2 font-mono text-[0.71875rem] text-stone-400">Reference: {error.digest}</p>}
      <button onClick={reset} className={`${buttonClass("primary")} mt-6`}>
        Try again
      </button>
    </div>
  );
}
