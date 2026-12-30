"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  type ApplicationList,
  type ApplicationRow,
  type DocumentType,
  type Governorate,
  api,
} from "@/lib/api";
import { formatDate } from "@/lib/format";
import { LATE_REASONS, PROBLEMS, SOURCES, STATUSES, TYPES } from "@/lib/labels";
import Badge from "../badge";
import { useSession } from "../session";
import { Pagination } from "../ui";

/** The filters of the form, named as the API names them. The status has its own tabs. */
const FORM_FILTERS = [
  "search",
  "type",
  "source",
  "governorate_id",
  "late",
  "problem",
  "missing_document_type_id",
  "from",
  "to",
  "needs_review",
];

const INPUT =
  "mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

/** Only the named parameters that have a value, always in the same order. */
function pick(params: URLSearchParams, names: string[]): URLSearchParams {
  const picked = new URLSearchParams();

  for (const name of names) {
    const value = params.get(name);
    if (value) picked.set(name, value);
  }

  return picked;
}

function Field({
  name,
  label,
  error,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

function Select({ name, value, options }: { name: string; value: string; options: [string, string][] }) {
  return (
    // Remounted when its options arrive, so the value of the URL gets selected.
    <select key={options.length} id={name} name={name} defaultValue={value} className={INPUT}>
      <option value="">الكل</option>
      {options.map(([option, label]) => (
        <option key={option} value={option}>
          {label}
        </option>
      ))}
    </select>
  );
}

function Filters({
  params,
  error,
  onApply,
}: {
  params: URLSearchParams;
  error: ApiError | null;
  onApply: (filters: URLSearchParams) => void;
}) {
  const { can } = useSession();
  const seesDocumentTypes = can("document_types.view");
  const [governorates, setGovernorates] = useState<Governorate[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DocumentType[]>([]);

  useEffect(() => {
    let cancelled = false;

    // Without these lists the other filters still work.
    api
      .governorates()
      .then((loaded) => {
        if (!cancelled) setGovernorates(loaded);
      })
      .catch(() => {});

    if (seesDocumentTypes) {
      api
        .documentTypes()
        .then((loaded) => {
          if (!cancelled) setDocumentTypes(loaded);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [seesDocumentTypes]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const filters = new URLSearchParams();

    new FormData(event.currentTarget).forEach((value, name) => {
      if (typeof value === "string" && value.trim()) filters.set(name, value.trim());
    });

    onApply(filters);
  }

  const value = (name: string) => params.get(name) ?? "";

  const selects: { name: string; label: string; options: [string, string][] }[] = [
    { name: "type", label: "النوع", options: Object.entries(TYPES) },
    { name: "source", label: "طريقة التقديم", options: Object.entries(SOURCES) },
    {
      name: "governorate_id",
      label: "المحافظة",
      options: governorates.map(({ id, name_ar }) => [String(id), name_ar]),
    },
    { name: "late", label: "التأخير", options: [["any", "كل المتأخرة"], ...Object.entries(LATE_REASONS)] },
    { name: "problem", label: "الإشكال", options: [["any", "أي إشكال"], ...Object.entries(PROBLEMS)] },
  ];

  if (seesDocumentTypes) {
    selects.push({
      name: "missing_document_type_id",
      label: "المستمسك الناقص",
      options: documentTypes.map(({ id, name }) => [String(id), name]),
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-6 rounded-xl border border-zinc-200 bg-white p-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field name="search" label="بحث" error={error?.field("search")}>
          <input
            id="search"
            name="search"
            type="search"
            maxLength={100}
            defaultValue={value("search")}
            placeholder="الاسم أو المالك أو الهاتف أو رقم الطلب"
            className={INPUT}
          />
        </Field>

        {selects.map(({ name, label, options }) => (
          <Field key={name} name={name} label={label} error={error?.field(name)}>
            <Select name={name} value={value(name)} options={options} />
          </Field>
        ))}

        <Field name="from" label="قُدّم من تاريخ" error={error?.field("from")}>
          <input id="from" name="from" type="date" defaultValue={value("from")} className={INPUT} />
        </Field>

        <Field name="to" label="إلى تاريخ" error={error?.field("to")}>
          <input id="to" name="to" type="date" defaultValue={value("to")} className={INPUT} />
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input
            name="needs_review"
            type="checkbox"
            value="1"
            defaultChecked={value("needs_review") === "1"}
            className="size-4 accent-teal-700"
          />
          فيها مستمسك ينتظر المراجعة
        </label>

        <div className="ms-auto flex gap-2">
          <button
            type="button"
            onClick={(event) => {
              // The form is remounted only when the URL changes, so what was typed but not applied is cleared here.
              event.currentTarget.form?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select").forEach((field) => {
                if (field instanceof HTMLInputElement && field.type === "checkbox") field.checked = false;
                else field.value = "";
              });
              onApply(new URLSearchParams());
            }}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100"
          >
            مسح
          </button>
          <button
            type="submit"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800"
          >
            تطبيق
          </button>
        </div>
      </div>
    </form>
  );
}

function Row({ application }: { application: ApplicationRow }) {
  const status = String(application.status);
  const pending = application.pending_documents_count ?? 0;

  return (
    <tr className="border-t border-zinc-100 align-top">
      <td className="px-4 py-3 text-zinc-500">{application.id}</td>
      <td className="px-4 py-3">
        <Link href={`/admin/applications/${application.id}`} className="font-medium text-teal-800 hover:underline">
          {application.name}
        </Link>
        <p className="mt-0.5 text-xs text-zinc-500">{application.owner_name}</p>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
        <bdi dir="ltr">{application.phone ?? "—"}</bdi>
      </td>
      <td className="px-4 py-3 text-zinc-600">{TYPES[String(application.type)] ?? "—"}</td>
      <td className="px-4 py-3 text-zinc-600">{application.governorate?.name_ar ?? "—"}</td>
      <td className="px-4 py-3">
        <Badge tone={status === "8" ? "teal" : status === "9" ? "red" : "zinc"}>{STATUSES[status] ?? status}</Badge>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {pending > 0 && <Badge tone="teal">بانتظار المراجعة: {pending}</Badge>}
          {application.late?.map((reason) => (
            <Badge key={reason} tone="amber">
              {LATE_REASONS[reason] ?? reason}
            </Badge>
          ))}
          {application.problems?.map((problem) => (
            <Badge key={problem} tone="red">
              {PROBLEMS[problem] ?? problem}
            </Badge>
          ))}
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
        {formatDate(application.submitted_at)}
      </td>
    </tr>
  );
}

function Applications() {
  const router = useRouter();
  const params = useSearchParams();

  // The URL holds the filters, so a filtered list can be reloaded, shared and gone back to.
  const formFilters = pick(params, FORM_FILTERS);
  const status = params.get("status") ?? "";
  const query = pick(params, [...FORM_FILTERS, "status", "page"]).toString();

  const [list, setList] = useState<ApplicationList | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  /** The query that `list` or `error` answers. */
  const [answered, setAnswered] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    api
      .applications(query)
      .then((loaded) => {
        if (cancelled) return;
        setList(loaded);
        setError(null);
        setAnswered(query);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setError(caught instanceof ApiError ? caught : new ApiError(0, "حدث خطأ غير متوقع."));
        setAnswered(query);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const loading = answered !== query;

  function open(filters: URLSearchParams, nextStatus: string, page = 1) {
    const next = new URLSearchParams(filters);
    if (nextStatus) next.set("status", nextStatus);
    if (page > 1) next.set("page", String(page));

    const search = next.toString();
    router.push(`/admin/applications${search && `?${search}`}`, { scroll: false });
  }

  const counts = list?.counts;
  const total = counts && Object.keys(STATUSES).reduce((sum, key) => sum + (counts[key] ?? 0), 0);
  const tabs: [string, string, number | undefined][] = [
    ["", "الكل", total],
    ...Object.entries(STATUSES).map(([key, label]): [string, string, number | undefined] => [
      key,
      label,
      counts && (counts[key] ?? 0),
    ]),
  ];

  // The errors of the form's fields are shown under them, anything else above the list.
  const generalError = error && !FORM_FILTERS.some((name) => error.field(name)) ? error.message : null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">الطلبات</h1>

      <Filters
        key={formFilters.toString()}
        params={formFilters}
        error={error}
        onApply={(filters) => open(filters, status)}
      />

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            aria-pressed={status === key}
            onClick={() => open(formFilters, key)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              status === key
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            {label}
            {count !== undefined && <span className="ms-1.5 text-xs opacity-75">{count}</span>}
          </button>
        ))}
      </div>

      {generalError && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{generalError}</p>
      )}

      {!list && loading && <p className="mt-4 text-sm text-zinc-500">جارٍ تحميل الطلبات…</p>}

      {list && !error && (
        <div aria-busy={loading} className={loading ? "opacity-50 transition-opacity" : "transition-opacity"}>
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-zinc-600">
                <tr>
                  {["الرقم", "الاسم", "الهاتف", "النوع", "المحافظة", "الحالة", "ملاحظات", "تاريخ التقديم"].map(
                    (heading) => (
                      <th key={heading} className="whitespace-nowrap px-4 py-2.5 text-right font-medium">
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {list.data.map((application) => (
                  <Row key={application.id} application={application} />
                ))}
                {list.data.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-zinc-500">
                      لا توجد طلبات مطابقة.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={list.meta}
            disabled={loading}
            onPage={(page) => open(formFilters, status, page)}
          />
        </div>
      )}
    </div>
  );
}

export default function ApplicationsPage() {
  const { can } = useSession();

  if (!can("applications.view")) {
    return <p className="text-sm text-zinc-500">لا تملك صلاحية الاطلاع على الطلبات.</p>;
  }

  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">جارٍ التحميل…</p>}>
      <Applications />
    </Suspense>
  );
}
