"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError, type Application, api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { LATE_REASONS, PROBLEMS, SOURCES, STATUSES, TYPES } from "@/lib/labels";
import Badge from "../../badge";
import { useSession } from "../../session";
import DecisionForm from "./decision-form";
import DocumentCard from "./document-card";
import InspectionSection from "./inspection-section";
import SendForDecision from "./send-for-decision";

/** The files' links are signed for 30 minutes, so the application is loaded again before they end. */
const REFRESH_EVERY = 25 * 60 * 1000;

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="font-semibold text-zinc-800">{title}</h2>
      <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
    </section>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-zinc-900">{children || "—"}</dd>
    </div>
  );
}

function Details({ id }: { id: string }) {
  const { can } = useSession();
  const [application, setApplication] = useState<Application | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    function load() {
      api
        .application(id)
        .then((loaded) => {
          if (cancelled) return;
          setApplication(loaded);
          setError(null);
        })
        .catch((caught: unknown) => {
          if (!cancelled) setError(caught instanceof ApiError ? caught.message : "حدث خطأ غير متوقع.");
        });
    }

    load();
    const timer = setInterval(load, REFRESH_EVERY);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [id]);

  if (!application) {
    return error ? (
      <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
    ) : (
      <p className="mt-4 text-sm text-zinc-500">جارٍ تحميل الطلب…</p>
    );
  }

  const { decision, user } = application;
  const status = Number(application.status);
  // A draft isn't submitted yet, and a rejected application is closed.
  const reviewable = can("applications.review") && status !== 1 && status !== 9;
  const located = application.latitude !== null && application.longitude !== null;

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-zinc-900">{application.name}</h1>
        <Badge tone={status === 8 ? "teal" : status === 9 ? "red" : "zinc"}>
          {STATUSES[String(status)] ?? status}
        </Badge>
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

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <Panel title="بيانات الطلب">
        <Item label="رقم الطلب">{application.id}</Item>
        <Item label="النوع">{TYPES[String(application.type)]}</Item>
        <Item label="طريقة التقديم">{SOURCES[String(application.source)]}</Item>
        <Item label="المالك">{application.owner_name}</Item>
        <Item label="الهاتف">{application.phone && <bdi dir="ltr">{application.phone}</bdi>}</Item>
        <Item label="المحافظة">{application.governorate?.name_ar}</Item>
        <Item label="العنوان">{application.address}</Item>
        <Item label="أقرب نقطة دالة">{application.landmark}</Item>
        <Item label="الموقع">
          {located && (
            <a
              href={`https://www.google.com/maps?q=${application.latitude},${application.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="text-teal-800 hover:underline"
            >
              عرض على الخريطة
            </a>
          )}
        </Item>
        <Item label="تاريخ التقديم">{formatDate(application.submitted_at)}</Item>
        <Item label="حساب المتقدم">
          {user && (
            <>
              {user.name}
              <span className="block text-xs text-zinc-500">
                <bdi>{user.email}</bdi>
              </span>
            </>
          )}
        </Item>
        {application.created_by && <Item label="سجّله">{application.created_by.name}</Item>}
        {application.notes && <Item label="ملاحظات">{application.notes}</Item>}
      </Panel>

      <InspectionSection application={application} onChanged={setApplication} />

      {status === 6 && can("applications.review") && (
        <SendForDecision application={application} onSent={setApplication} />
      )}

      {status === 7 && can("applications.decide") && (
        <DecisionForm application={application} onDecided={setApplication} />
      )}

      {decision && (
        <Panel title="القرار">
          <Item label="القرار">{decision.approved ? "مقبول" : "مرفوض"}</Item>
          <Item label="صاحب القرار">{decision.decided_by?.name}</Item>
          <Item label="التاريخ">{formatDate(decision.decided_at)}</Item>
          {decision.note && <Item label="الملاحظة">{decision.note}</Item>}
        </Panel>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-800">المستمسكات</h2>
        {can("applications.review") && !reviewable && (
          <p className="mt-1 text-sm text-zinc-500">
            {status === 1 ? "الطلب مسودة، تُراجع مستمسكاته بعد تقديمه." : "الطلب مرفوض، فلا تتغير مستمسكاته."}
          </p>
        )}
        <ul className="mt-3 flex flex-col gap-3">
          {application.documents.map((line) => (
            <DocumentCard
              key={line.document_type.id}
              applicationId={application.id}
              line={line}
              reviewable={reviewable}
              onReviewed={setApplication}
            />
          ))}
        </ul>
      </section>
    </>
  );
}

export default function ApplicationPage() {
  const { can } = useSession();
  const { id } = useParams<{ id: string }>();

  if (!can("applications.view")) {
    return <p className="text-sm text-zinc-500">لا تملك صلاحية الاطلاع على الطلبات.</p>;
  }

  return (
    <div>
      <Link href="/admin/applications" className="text-sm text-teal-800 hover:underline">
        → الطلبات
      </Link>
      <Details key={id} id={id} />
    </div>
  );
}
