"use client";

import { useState } from "react";
import { ApiError, type Application, api } from "@/lib/api";

/** The officer passes an inspected application on to the approver. */
export default function SendForDecision({
  application,
  onSent,
}: {
  application: Application;
  onSent: (application: Application) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Every required document must still be verified.
  const unverified = application.documents.filter((line) => line.is_required && line.document?.status !== 2);

  async function send() {
    setSubmitting(true);
    setError(null);

    try {
      onSent(await api.sendForDecision(application.id));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "حدث خطأ غير متوقع.");
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-teal-700/30 bg-white p-5">
      <h2 className="font-semibold text-zinc-800">إرسال للقرار</h2>

      {unverified.length > 0 ? (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          لا يمكن إرسال الطلب قبل قبول هذه المستمسكات: {unverified.map((line) => line.document_type.name).join("، ")}
        </p>
      ) : (
        <p className="mt-2 text-sm text-zinc-600">تم الكشف، ويمكن إرسال الطلب إلى صاحب القرار.</p>
      )}

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <button
        type="button"
        disabled={submitting || unverified.length > 0}
        onClick={send}
        className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
      >
        {submitting ? "جارٍ الإرسال…" : "إرسال للقرار"}
      </button>
    </section>
  );
}
