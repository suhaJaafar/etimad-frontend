"use client";

import { useState } from "react";
import { type Analysis, ApiError, type Application, type ChecklistLine, api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { DOCUMENT_STATUSES, REJECTION_REASONS, VERDICTS } from "@/lib/labels";
import Badge, { type Tone } from "../../badge";

const STATUS_TONES: Record<number, Tone> = { 1: "amber", 2: "teal", 3: "red", 4: "red" };

const INPUT =
  "mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";
const PRIMARY = "rounded-lg px-4 py-2 text-sm font-medium text-white transition disabled:opacity-60";
const SECONDARY =
  "rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm transition hover:bg-zinc-100 disabled:opacity-60";

/** What the automatic check read. It only suggests, the decision is the staff's. */
function AnalysisNote({ analysis }: { analysis: Analysis }) {
  if (analysis.status !== 2) {
    return (
      <p className="mt-3 text-xs text-zinc-500">
        {analysis.status === 1 ? "الفحص التلقائي قيد التنفيذ." : "تعذّر الفحص التلقائي."}
      </p>
    );
  }

  const names = [...(analysis.person_names ?? []), ...(analysis.organization_names ?? [])];

  return (
    <div className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-xs leading-6 text-zinc-600">
      <p>
        <span className="font-medium text-zinc-700">الفحص التلقائي (اقتراح): </span>
        <span className={analysis.verdict === 1 ? "text-teal-800" : "text-amber-700"}>
          {VERDICTS[String(analysis.verdict)] ?? "—"}
        </span>
        {analysis.name_matches === true && " · الاسم مطابق"}
        {analysis.name_matches === false && <span className="text-amber-700"> · الاسم غير مطابق</span>}
      </p>
      {names.length > 0 && <p>الأسماء المقروءة: {names.join("، ")}</p>}
      {analysis.fields?.map(({ label, value }, index) => (
        <p key={index}>
          {label}: <bdi>{value}</bdi>
        </p>
      ))}
      {analysis.note && <p>{analysis.note}</p>}
    </div>
  );
}

export default function DocumentCard({
  applicationId,
  line,
  reviewable,
  onReviewed,
}: {
  applicationId: number;
  line: ChecklistLine;
  /** Whether this staff member can review the documents of this application now. */
  reviewable: boolean;
  onReviewed: (application: Application) => void;
}) {
  const { document_type: type, document } = line;
  const [form, setForm] = useState<"verify" | "reject" | null>(null);
  const [expiresOn, setExpiresOn] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  // A mistaken review can be turned around; an expired document waits for a new upload.
  const canVerify = reviewable && (document?.status === 1 || document?.status === 3);
  const canReject = reviewable && (document?.status === 1 || document?.status === 2);

  function show(next: "verify" | "reject" | null) {
    setForm(next);
    setError(null);
    if (next === "verify") setExpiresOn(document?.analysis?.suggested_expires_on ?? "");
    if (next === "reject") {
      setReason("");
      setNote("");
    }
  }

  async function send(review: () => Promise<Application>) {
    setSubmitting(true);
    setError(null);

    try {
      onReviewed(await review());
      setForm(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(0, "حدث خطأ غير متوقع."));
    } finally {
      setSubmitting(false);
    }
  }

  const expiresError = error?.field("expires_on");
  const reasonError = error?.field("reason");
  const noteError = error?.field("note");
  const generalError = error && !expiresError && !reasonError && !noteError ? error.message : null;

  return (
    <li className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-medium text-zinc-900">
            {type.name}
            {!line.is_required && <span className="ms-2 text-xs font-normal text-zinc-500">اختياري</span>}
          </h3>
          {type.description && <p className="mt-0.5 text-xs text-zinc-500">{type.description}</p>}
        </div>
        {document ? (
          <Badge tone={STATUS_TONES[document.status] ?? "zinc"}>
            {DOCUMENT_STATUSES[String(document.status)] ?? document.status}
          </Badge>
        ) : (
          <Badge tone="zinc">لم يُرفع</Badge>
        )}
      </div>

      {document && (
        <>
          <ul className="mt-3 flex flex-wrap gap-2">
            {document.files.map((file) => (
              <li key={file.id}>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block rounded-lg border border-zinc-300 px-3 py-1.5 text-xs text-teal-800 transition hover:bg-teal-50"
                >
                  <bdi>{file.name}</bdi>
                </a>
              </li>
            ))}
          </ul>

          {document.expires_on && (
            <p className="mt-3 text-sm text-zinc-600">صالح لغاية {formatDate(document.expires_on)}</p>
          )}
          {document.rejection_reason !== null && (
            <p className="mt-3 text-sm text-red-700">
              سبب الرفض: {REJECTION_REASONS[String(document.rejection_reason)] ?? document.rejection_reason}
              {document.rejection_note && ` — ${document.rejection_note}`}
            </p>
          )}
          {document.reviewed_at && (
            <p className="mt-1 text-xs text-zinc-500">
              راجعه {document.reviewed_by?.name ?? "—"} في {formatDate(document.reviewed_at)}
            </p>
          )}

          {document.analysis && <AnalysisNote analysis={document.analysis} />}
        </>
      )}

      {document && form === null && (canVerify || canReject) && (
        <div className="mt-4 flex gap-2">
          {canVerify && (
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                type.has_expiry
                  ? show("verify")
                  : send(() => api.verifyDocument(applicationId, document.id, null))
              }
              className={`${PRIMARY} bg-teal-700 hover:bg-teal-800`}
            >
              {submitting ? "جارٍ الحفظ…" : "قبول"}
            </button>
          )}
          {canReject && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => show("reject")}
              className={`${SECONDARY} text-red-700`}
            >
              رفض
            </button>
          )}
        </div>
      )}

      {document && form !== null && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            send(() =>
              form === "verify"
                ? api.verifyDocument(applicationId, document.id, expiresOn || null)
                : api.rejectDocument(applicationId, document.id, reason, note.trim()),
            );
          }}
          className="mt-4 flex max-w-md flex-col gap-4 border-t border-zinc-100 pt-4"
        >
          {form === "verify" ? (
            <div>
              <label htmlFor={`expires-${document.id}`} className="block text-sm font-medium text-zinc-700">
                تاريخ انتهاء الصلاحية
              </label>
              <input
                id={`expires-${document.id}`}
                type="date"
                value={expiresOn}
                onChange={(event) => setExpiresOn(event.target.value)}
                className={INPUT}
              />
              {document.analysis?.suggested_expires_on && (
                <p className="mt-1.5 text-xs text-zinc-500">التاريخ مقترح من الفحص التلقائي، طابقه مع المستمسك.</p>
              )}
              {expiresError && <p className="mt-1.5 text-sm text-red-600">{expiresError}</p>}
            </div>
          ) : (
            <>
              <div>
                <label htmlFor={`reason-${document.id}`} className="block text-sm font-medium text-zinc-700">
                  سبب الرفض
                </label>
                <select
                  id={`reason-${document.id}`}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className={INPUT}
                >
                  <option value="">اختر السبب</option>
                  {Object.entries(REJECTION_REASONS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {reasonError && <p className="mt-1.5 text-sm text-red-600">{reasonError}</p>}
              </div>
              <div>
                <label htmlFor={`note-${document.id}`} className="block text-sm font-medium text-zinc-700">
                  ملاحظة للمتقدم {reason !== "6" && <span className="font-normal text-zinc-500">(اختيارية)</span>}
                </label>
                <textarea
                  id={`note-${document.id}`}
                  rows={2}
                  maxLength={500}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className={INPUT}
                />
                {noteError && <p className="mt-1.5 text-sm text-red-600">{noteError}</p>}
              </div>
            </>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className={`${PRIMARY} ${form === "verify" ? "bg-teal-700 hover:bg-teal-800" : "bg-red-600 hover:bg-red-700"}`}
            >
              {submitting ? "جارٍ الحفظ…" : form === "verify" ? "تأكيد القبول" : "تأكيد الرفض"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => show(null)}
              className={`${SECONDARY} text-zinc-700`}
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {generalError && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{generalError}</p>
      )}
    </li>
  );
}
