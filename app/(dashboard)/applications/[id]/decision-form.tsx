"use client";

import { useState } from "react";
import { ApiError, type Application, type Decision, api } from "@/lib/api";

/** The approver's final word. It can't be taken back, so it is chosen first and then confirmed. */
export default function DecisionForm({
  application,
  onDecided,
}: {
  application: Application;
  onDecided: (application: Application) => void;
}) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  // Approving needs every required document still verified.
  const unverified = application.documents.filter((line) => line.is_required && line.document?.status !== 2);
  const approving = decision === "approved";

  function choose(next: Decision | null) {
    setDecision(next);
    setNote("");
    setError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision) return;

    setSubmitting(true);
    setError(null);

    try {
      onDecided(await api.decide(application.id, decision, note.trim()));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(0, "حدث خطأ غير متوقع."));
      setSubmitting(false);
    }
  }

  const noteError = error?.field("note");

  return (
    <section className="mt-6 rounded-xl border border-teal-700/30 bg-white p-5">
      <h2 className="font-semibold text-zinc-800">القرار النهائي</h2>

      {unverified.length > 0 && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          لا يمكن قبول الطلب قبل قبول هذه المستمسكات: {unverified.map((line) => line.document_type.name).join("، ")}
        </p>
      )}

      {decision === null ? (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={unverified.length > 0}
            onClick={() => choose("approved")}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            قبول الطلب
          </button>
          <button
            type="button"
            onClick={() => choose("rejected")}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-red-700 transition hover:bg-zinc-100"
          >
            رفض الطلب
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-4 flex max-w-md flex-col gap-4">
          <p className="text-sm text-zinc-700">
            {approving ? "سيُقبل الطلب ويُبلَّغ المتقدم." : "سيُرفض الطلب ويُغلق ويُبلَّغ المتقدم بالسبب."} لا يمكن
            التراجع عن القرار.
          </p>

          <div>
            <label htmlFor="decision-note" className="block text-sm font-medium text-zinc-700">
              {approving ? "ملاحظة للمتقدم " : "سبب الرفض"}
              {approving && <span className="font-normal text-zinc-500">(اختيارية)</span>}
            </label>
            <textarea
              id="decision-note"
              rows={3}
              maxLength={2000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
            {noteError && <p className="mt-1.5 text-sm text-red-600">{noteError}</p>}
          </div>

          {error && !noteError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition disabled:opacity-60 ${
                approving ? "bg-teal-700 hover:bg-teal-800" : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {submitting ? "جارٍ الحفظ…" : approving ? "تأكيد قبول الطلب" : "تأكيد رفض الطلب"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => choose(null)}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-60"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
