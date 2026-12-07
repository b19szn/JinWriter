"use client";

import { createContext, useContext } from "react";

export interface SessionUser {
  name: string;
  email: string;
  isAdmin: boolean;
  /** Label for the affiliate menu item, or null to hide it. */
  affiliateMenu?: string | null;
  /** Plan and today's usage, for display only (limits are enforced on the server). */
  plan?: {
    name: string;
    paid: boolean;
    humanizePerDay: number;
    scansPerDay: number;
    writesPerDay: number;
    wordsPerInput: number;
    usedHumanize: number;
    usedScans: number;
    usedWrites: number;
  };
}

const UserContext = createContext<SessionUser | null>(null);

/** Gives client components the signed-in user (fetched on the server, never trusted for access). */
export function UserProvider({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

export function useCurrentUser(): SessionUser | null {
  return useContext(UserContext);
}
