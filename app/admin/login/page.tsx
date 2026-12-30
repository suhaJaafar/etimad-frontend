"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await api.login(email, password);
      router.replace("/admin");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(0, "حدث خطأ غير متوقع."));
      setSubmitting(false);
    }
  }

  const emailError = error?.field("email");
  const passwordError = error?.field("password");
  const generalError = error && Object.keys(error.errors).length === 0 ? error.message : null;

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-zinc-900">اعتماد</h1>
        <p className="mt-1 text-sm text-zinc-500">سجّل الدخول إلى لوحة الموظفين</p>

        <form onSubmit={submit} className="mt-8 flex flex-col gap-5" noValidate>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-zinc-700">
              البريد الإلكتروني
            </label>
            <input
              id="email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-left outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
            {emailError && <p className="mt-1.5 text-sm text-red-600">{emailError}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-zinc-700">
              كلمة المرور
            </label>
            <input
              id="password"
              name="password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-left outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
            {passwordError && <p className="mt-1.5 text-sm text-red-600">{passwordError}</p>}
          </div>

          {generalError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{generalError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting ? "جارٍ الدخول…" : "دخول"}
          </button>
        </form>
      </div>
    </div>
  );
}
