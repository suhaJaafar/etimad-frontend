"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { type Account, api, getAccount, getToken } from "@/lib/api";
import { SessionProvider } from "./session";
import Sidebar from "./sidebar";

/**
 * The pages behind the sign-in: no token means /login, and the account and its permissions are loaded once here so every page
 * and button can hide what this staff member can't do. A 401 anywhere also lands on /login (see lib/api.ts).
 */
export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  const router = useRouter();
  const [loaded, setLoaded] = useState<{ account: Account | null; permissions: string[] } | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/admin/login");

      return;
    }

    let cancelled = false;

    Promise.all([api.me(), api.permissions()])
      .then(([account, permissions]) => {
        if (!cancelled) setLoaded({ account, permissions });
      })
      .catch(() => {
        // A 401 is already on its way to /login; anything else leaves the لوحة with no permissions.
        if (!cancelled) setLoaded({ account: getAccount(), permissions: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  const permissions = loaded?.permissions;

  const can = useCallback(
    (permission: string) => (permissions ?? []).includes(permission),
    [permissions],
  );

  const session = useMemo(
    () => ({ account: loaded?.account ?? null, permissions: permissions ?? [], can }),
    [loaded, permissions, can],
  );

  if (!loaded) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">جارٍ التحميل…</div>
    );
  }

  return (
    <SessionProvider value={session}>
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 overflow-x-auto p-8">{children}</main>
      </div>
    </SessionProvider>
  );
}
