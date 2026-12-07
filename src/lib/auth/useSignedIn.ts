"use client";

import { useSyncExternalStore } from "react";

/** Readable hint cookie set next to the httpOnly session cookie. Not proof of a session; UI only. */
export const SIGNED_IN_HINT = "jw_in";

const read = () => document.cookie.split("; ").some((c) => c === `${SIGNED_IN_HINT}=1`);
const noop = () => () => {};

/**
 * Whether the visitor looks signed in, read in the browser. Lets public pages stay
 * static (cached at the edge) instead of reading cookies on the server for every visit.
 * Renders as signed out first, then updates after hydration.
 */
export function useSignedIn(): boolean {
  return useSyncExternalStore(noop, read, () => false);
}
