"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useSession } from "./session";

/** Every page of the لوحة and the permission that shows it. */
const LINKS = [
  { href: "/admin", label: "الرئيسية", permission: "dashboard.view" },
  { href: "/admin/applications", label: "الطلبات", permission: "applications.view" },
  { href: "/admin/inspections", label: "الكشوفات الموقعية", permission: "inspections.view" },
  { href: "/admin/document-types", label: "المستمسكات", permission: "document_types.view" },
  { href: "/admin/admins", label: "فريق العمل", permission: "admins.view" },
  { href: "/admin/users", label: "المتقدمون", permission: "users.view" },
  { href: "/admin/roles", label: "الأدوار والصلاحيات", permission: "roles.view" },
];

export default function Sidebar() {
  const { account, can } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  async function logout() {
    setLeaving(true);
    await api.logout();
    router.replace("/admin/login");
  }

  return (
    <aside className="flex w-64 shrink-0 flex-col border-l border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-6 py-5">
        <p className="text-xl font-bold text-teal-800">اعتماد</p>
        <p className="mt-0.5 text-xs text-zinc-500">لوحة الموظفين</p>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {LINKS.filter((link) => can(link.permission)).map((link) => {
          const active = pathname === link.href || (link.href !== "/admin" && pathname.startsWith(`${link.href}/`));

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3 py-2 text-sm transition ${
                active ? "bg-teal-50 font-medium text-teal-800" : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-zinc-200 p-4">
        <p className="truncate text-sm font-medium text-zinc-800">{account?.name}</p>
        <p dir="ltr" className="truncate text-right text-xs text-zinc-500">
          {account?.email}
        </p>
        <button
          type="button"
          onClick={logout}
          disabled={leaving}
          className="mt-3 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-60"
        >
          {leaving ? "جارٍ الخروج…" : "تسجيل الخروج"}
        </button>
      </div>
    </aside>
  );
}
