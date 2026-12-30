"use client";

import { createContext, useContext } from "react";
import type { Account } from "@/lib/api";

export type Session = {
  account: Account | null;
  permissions: string[];
  /** Whether the signed-in staff member passes a permission, such as `dashboard.view`. */
  can: (permission: string) => boolean;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ value, children }: { value: Session; children: React.ReactNode }) {
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);

  if (!session) throw new Error("useSession خارج صفحات اللوحة.");

  return session;
}
