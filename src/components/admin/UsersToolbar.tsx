"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "admins", label: "Admins" },
  { value: "suspended", label: "Suspended" },
  { value: "locked", label: "Locked" },
];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "recent", label: "Recently active" },
  { value: "name", label: "Name (A–Z)" },
];

/** Search, filter and sort controls; all state lives in the URL so views can be shared and bookmarked. */
export default function UsersToolbar({ counts }: { counts: Partial<Record<string, number>> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const filter = params.get("filter") ?? "all";
  const sort = params.get("sort") ?? "newest";
  const first = useRef(true);

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v && !(k === "filter" && v === "all") && !(k === "sort" && v === "newest")) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page"); // any change returns to page 1
    next.delete("deleted");
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  // Search as you type, with a short pause so we don't query on every keystroke.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => update({ q: q.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Filter users">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          return (
            <button
              key={f.value}
              role="tab"
              aria-selected={active}
              onClick={() => update({ filter: f.value })}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[0.78125rem] font-medium transition-colors ${
                active ? "bg-ink-700 text-white" : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {f.label}
              {counts[f.value] !== undefined && (
                <span className={`ml-1.5 tabular-nums ${active ? "text-ink-200" : "text-stone-400"}`}>
                  {counts[f.value]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <label className="relative flex-1 sm:w-64 sm:flex-none">
          <span className="sr-only">Search users</span>
          {pending ? (
            <Loader2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 animate-spin text-stone-400" />
          ) : (
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          )}
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or email"
            className="h-9 w-full rounded-lg border border-stone-300 bg-white pl-9 pr-8 text-[0.84375rem] placeholder:text-stone-400 focus:border-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-100 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-stone-400 hover:text-stone-700"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </label>
        <label>
          <span className="sr-only">Sort users</span>
          <select
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
            className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-[0.8125rem] text-stone-700 focus:border-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-100"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
