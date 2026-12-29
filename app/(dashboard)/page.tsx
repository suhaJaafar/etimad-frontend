"use client";

import { useEffect, useState } from "react";
import { ApiError, type LateReason, type Problem, type Statistics, api } from "@/lib/api";
import { LATE_REASONS, PROBLEMS, STATUSES } from "@/lib/labels";
import { useSession } from "./session";

const TYPES: Record<string, string> = {
  "1": "الشركات",
  "2": "المكاتب",
};

function Card({ label, value, tone = "zinc" }: { label: string; value: number; tone?: "zinc" | "amber" | "red" }) {
  const tones = {
    zinc: "text-zinc-900",
    amber: "text-amber-600",
    red: "text-red-600",
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <div className="flex items-baseline gap-3">
        <h2 className="text-lg font-semibold text-zinc-800">{title}</h2>
        {hint && <span className="text-xs text-zinc-500">{hint}</span>}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function HomePage() {
  const { can } = useSession();
  const allowed = can("dashboard.view");

  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!allowed) return;

    let cancelled = false;

    api
      .statistics()
      .then((loaded) => {
        if (!cancelled) setStatistics(loaded);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof ApiError ? caught.message : "حدث خطأ غير متوقع.");
      });

    return () => {
      cancelled = true;
    };
  }, [allowed]);

  if (!allowed) {
    return <p className="text-sm text-zinc-500">لا تملك صلاحية الاطلاع على الإحصائيات.</p>;
  }

  if (error) {
    return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  }

  if (!statistics) {
    return <p className="text-sm text-zinc-500">جارٍ تحميل الإحصائيات…</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">الإحصائيات</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card label="مجموع الطلبات" value={statistics.total} />
        {Object.entries(statistics.by_type).map(([type, count]) => (
          <Card key={type} label={TYPES[type] ?? type} value={count} />
        ))}
        <Card label="متأخرة" value={statistics.late.total} tone="amber" />
      </div>

      <Section title="الطلبات حسب الحالة">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(statistics.by_status).map(([status, count]) => (
            <Card key={status} label={STATUSES[status] ?? status} value={count} />
          ))}
        </div>
      </Section>

      <Section
        title="الطلبات المتأخرة"
        hint={`أكثر من ${statistics.late_after_days} أيام — المجموع ${statistics.late.total}`}
      >
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {(Object.entries(statistics.late.reasons) as [LateReason, number][]).map(([reason, count]) => (
            <Card key={reason} label={LATE_REASONS[reason] ?? reason} value={count} tone="amber" />
          ))}
        </div>
      </Section>

      <Section title="الطلبات التي فيها إشكال" hint={`المجموع ${statistics.problems.total}`}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {(Object.entries(statistics.problems.problems) as [Problem, number][]).map(([problem, count]) => (
            <Card key={problem} label={PROBLEMS[problem] ?? problem} value={count} tone="red" />
          ))}
        </div>
      </Section>

      <Section title="المستمسكات الناقصة" hint="عدد الطلبات المفتوحة التي لا تملك مستمسكاً سارياً">
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr>
                <th className="px-4 py-2.5 text-right font-medium">المستمسك</th>
                <th className="px-4 py-2.5 text-right font-medium">يخص</th>
                <th className="px-4 py-2.5 text-left font-medium">الطلبات</th>
              </tr>
            </thead>
            <tbody>
              {statistics.missing_documents.map(({ document_type: type, count }) => (
                <tr key={type.id} className="border-t border-zinc-100">
                  <td className="px-4 py-2.5 text-zinc-800">{type.name}</td>
                  <td className="px-4 py-2.5 text-zinc-500">
                    {type.applies_to === null ? "الشركات والمكاتب" : (TYPES[String(type.applies_to)] ?? "—")}
                  </td>
                  <td className="px-4 py-2.5 text-left font-medium text-zinc-900">{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
