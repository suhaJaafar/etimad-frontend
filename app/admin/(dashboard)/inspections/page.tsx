"use client";

import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type InspectionRow, api } from "@/lib/api";
import { formatDateTime, isDayPassed } from "@/lib/format";
import Badge from "../badge";
import { useLoad } from "../hooks";
import { useSession } from "../session";
import { ErrorBox, Field, INPUT, Pagination, PRIMARY, RowButton, SECONDARY, Table } from "../ui";
import VisitForm from "./visit-form";

/** The visits still to do come first; `all` drops the filter. */
const TABS: [string, string][] = [
  ["0", "بانتظار التقرير"],
  ["1", "قُدّم تقريرها"],
  ["all", "الكل"],
];

const FORM_FILTERS = ["inspector_id", "from", "to", "mine"];

function formFilters(params: URLSearchParams): URLSearchParams {
  const filters = new URLSearchParams();

  for (const name of FORM_FILTERS) {
    const value = params.get(name);
    if (value) filters.set(name, value);
  }

  return filters;
}

/** What the API is asked for the URL. */
function toQuery(params: URLSearchParams): string {
  const query = formFilters(params);
  const reported = params.get("reported") ?? "0";
  const page = params.get("page");

  if (reported !== "all") query.set("reported", reported);
  if (page) query.set("page", page);

  return query.toString();
}

function State({ visit }: { visit: InspectionRow }) {
  if (visit.is_reported) {
    return <Badge tone={visit.recommended ? "teal" : "red"}>{visit.recommended ? "موصى به" : "غير موصى به"}</Badge>;
  }

  return isDayPassed(visit.scheduled_at) ? <Badge tone="amber">تجاوز موعده</Badge> : <Badge tone="zinc">قادم</Badge>;
}

function Inspections() {
  const { account, can } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const canSchedule = can("inspections.schedule");
  // Only those who schedule can list the inspectors, so the others have no filter by inspector.
  const { data: inspectors } = useLoad(api.inspectors, canSchedule);
  const [form, setForm] = useState<{ visit: InspectionRow | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // The URL holds the filters, as in the applications.
  const filters = formFilters(params);
  const tab = params.get("reported") ?? "0";
  const query = toQuery(params);

  const load = useCallback(() => api.inspections(query), [query]);
  const { data: list, error, failure, reload } = useLoad(load);
  const fieldError = FORM_FILTERS.some((name) => failure?.field(name));

  function open(next: URLSearchParams, nextTab: string, nextPage = 1) {
    const url = new URLSearchParams(next);
    if (nextTab !== "0") url.set("reported", nextTab);
    if (nextPage > 1) url.set("page", String(nextPage));

    const search = url.toString();
    router.push(`/admin/inspections${search && `?${search}`}`, { scroll: false });
  }

  function apply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const next = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, name) => {
      if (typeof value === "string" && value) next.set(name, value);
    });
    open(next, tab);
  }

  // The report is the assigned inspector's to make, or the Super Admin's.
  const reports = (visit: InspectionRow) =>
    can("inspections.report") && !visit.is_reported && (account?.is_owner || visit.inspector?.id === account?.id);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zinc-900">الكشوفات الموقعية</h1>
        {canSchedule && can("applications.view") && (
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setForm({ visit: null });
            }}
            className={PRIMARY}
          >
            تحديد موعد كشف
          </button>
        )}
      </div>

      <form
        key={filters.toString()}
        onSubmit={apply}
        noValidate
        className="mt-6 rounded-xl border border-zinc-200 bg-white p-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {canSchedule && (
            <Field id="inspector_id" label="الكاشف" error={failure?.field("inspector_id")}>
              {/* Remounted when its options arrive, so the value of the URL gets selected. */}
              <select
                key={inspectors?.length}
                id="inspector_id"
                name="inspector_id"
                defaultValue={filters.get("inspector_id") ?? ""}
                className={INPUT}
              >
                <option value="">الكل</option>
                {inspectors?.map((inspector) => (
                  <option key={inspector.id} value={inspector.id}>
                    {inspector.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field id="from" label="من تاريخ" error={failure?.field("from")}>
            <input id="from" name="from" type="date" defaultValue={filters.get("from") ?? ""} className={INPUT} />
          </Field>
          <Field id="to" label="إلى تاريخ" error={failure?.field("to")}>
            <input id="to" name="to" type="date" defaultValue={filters.get("to") ?? ""} className={INPUT} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {can("inspections.report") && (
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                name="mine"
                type="checkbox"
                value="1"
                defaultChecked={filters.get("mine") === "1"}
                className="size-4 accent-teal-700"
              />
              كشوفاتي فقط
            </label>
          )}
          <div className="ms-auto flex gap-2">
            <button
              type="button"
              onClick={(event) => {
                // What was chosen but not applied isn't in the URL, so it is cleared here.
                event.currentTarget.form
                  ?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select")
                  .forEach((field) => {
                    if (field instanceof HTMLInputElement && field.type === "checkbox") field.checked = false;
                    else field.value = "";
                  });
                open(new URLSearchParams(), tab);
              }}
              className={SECONDARY}
            >
              مسح
            </button>
            <button type="submit" className={PRIMARY}>
              تطبيق
            </button>
          </div>
        </div>
      </form>

      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => open(filters, key)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              tab === key
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <p role="status" className="mt-4 rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">
          {notice}
        </p>
      )}
      {error && !fieldError && <ErrorBox>{error}</ErrorBox>}
      {!list && !error && <p className="mt-4 text-sm text-zinc-500">جارٍ التحميل…</p>}

      {list && !error && (
        <>
          <Table headings={["الموعد", "الطلب", "العنوان", "الكاشف", "الحالة", "الصور", "الإجراءات"]}>
            {list.data.map((visit) => {
              const { application } = visit;

              return (
                <tr key={visit.id} className="border-t border-zinc-100 align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-800">{formatDateTime(visit.scheduled_at)}</td>
                  <td className="px-4 py-3">
                    {can("applications.view") ? (
                      <Link
                        href={`/admin/applications/${application.id}`}
                        className="font-medium text-teal-800 hover:underline"
                      >
                        {application.name}
                      </Link>
                    ) : (
                      <span className="font-medium text-zinc-900">{application.name}</span>
                    )}
                    {application.phone && (
                      <p className="mt-0.5 text-xs text-zinc-500">
                        <bdi dir="ltr">{application.phone}</bdi>
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">
                    <p>{[application.governorate?.name_ar, application.address].filter(Boolean).join("، ") || "—"}</p>
                    {application.landmark && <p className="mt-0.5 text-xs text-zinc-500">{application.landmark}</p>}
                    {application.latitude !== null && application.longitude !== null && (
                      <a
                        href={`https://www.google.com/maps?q=${application.latitude},${application.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-teal-800 hover:underline"
                      >
                        عرض على الخريطة
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{visit.inspector?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <State visit={visit} />
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{visit.photos_count}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {canSchedule && !visit.is_reported && (
                        <RowButton
                          onClick={() => {
                            setNotice(null);
                            setForm({ visit });
                          }}
                        >
                          تعديل الموعد
                        </RowButton>
                      )}
                      {/* The photos and the report are on the application's page. */}
                      {reports(visit) && can("applications.view") && (
                        <Link
                          href={`/admin/applications/${application.id}`}
                          className="whitespace-nowrap text-xs text-teal-800 hover:underline"
                        >
                          تقديم التقرير
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {list.data.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                  لا توجد كشوفات مطابقة.
                </td>
              </tr>
            )}
          </Table>
          <Pagination meta={list.meta} onPage={(next) => open(filters, tab, next)} />
        </>
      )}

      {form && (
        <VisitForm
          application={form.visit?.application ?? null}
          visit={form.visit}
          onDone={(application) => {
            setForm(null);
            setNotice(`حُفظ موعد كشف ${application.name}.`);
            reload();
          }}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}

export default function InspectionsPage() {
  const { can } = useSession();

  if (!can("inspections.view")) {
    return <p className="text-sm text-zinc-500">لا تملك صلاحية الاطلاع على هذه الصفحة.</p>;
  }

  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">جارٍ التحميل…</p>}>
      <Inspections />
    </Suspense>
  );
}
