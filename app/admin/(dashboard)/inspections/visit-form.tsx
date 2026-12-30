"use client";

import { useCallback, useState } from "react";
import { type Application, type Person, type VisitBody, api } from "@/lib/api";
import { toDateTimeInput } from "@/lib/format";
import { useLoad, useSubmit } from "../hooks";
import { Field, FormModal, INPUT } from "../ui";

/** Sets a visit, or moves the one given to another time or inspector. */
export default function VisitForm({
  application,
  visit,
  onDone,
  onClose,
}: {
  /** Null to choose one of the complete applications. */
  application: { id: number; name: string } | null;
  /** Null to set a new one. */
  visit: { scheduled_at: string; inspector?: Person | null } | null;
  onDone: (application: Application) => void;
  onClose: () => void;
}) {
  const { submitting, error, submit } = useSubmit();
  const { data, error: inspectorsError } = useLoad(api.inspectors);
  const inspectors = data ?? [];
  const loadComplete = useCallback(() => api.applications("status=4&per_page=100"), []);
  const complete = useLoad(loadComplete, application === null);

  const currentTime = visit ? toDateTimeInput(visit.scheduled_at) : "";
  const currentInspector = visit?.inspector ? String(visit.inspector.id) : "";
  const [applicationId, setApplicationId] = useState(application ? String(application.id) : "");
  const [scheduledAt, setScheduledAt] = useState(currentTime);
  const [inspectorId, setInspectorId] = useState(currentInspector);
  const [unchosen, setUnchosen] = useState(false);

  const current = visit?.inspector;
  const options =
    current && !inspectors.some((inspector) => inspector.id === current.id) ? [current, ...inspectors] : inspectors;

  function save() {
    setUnchosen(!applicationId);
    if (!applicationId) return;

    const body: VisitBody = {};
    // Only what changed: the time of an overdue visit is past, so the API would refuse it again.
    if (!visit || scheduledAt !== currentTime) body.scheduled_at = scheduledAt || null;
    if (!visit || inspectorId !== currentInspector) body.inspector_id = inspectorId ? Number(inspectorId) : null;

    let saved: Application;

    submit(
      async () => {
        saved = await api.saveVisit(Number(applicationId), visit === null, body);
      },
      () => onDone(saved),
    );
  }

  return (
    <FormModal
      title={visit ? "تعديل موعد الكشف" : "تحديد موعد كشف"}
      fields={["scheduled_at", "inspector_id"]}
      error={error}
      submitting={submitting}
      onSubmit={save}
      onClose={onClose}
    >
      {application ? (
        <p className="text-sm text-zinc-700">{application.name}</p>
      ) : (
        <Field
          id="application_id"
          label="الطلب"
          hint={complete.data?.data.length === 0 ? "لا توجد طلبات مكتملة تنتظر الكشف." : "الطلبات المكتملة فقط."}
          error={complete.error ?? (unchosen ? "اختر الطلب." : undefined)}
        >
          <select
            id="application_id"
            value={applicationId}
            onChange={(event) => setApplicationId(event.target.value)}
            className={INPUT}
          >
            <option value="">اختر الطلب</option>
            {complete.data?.data.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
                {row.governorate && ` — ${row.governorate.name_ar}`}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field
        id="scheduled_at"
        label="الموعد"
        hint="بتوقيت بغداد، ويُبلَّغ به المتقدم."
        error={error?.field("scheduled_at")}
      >
        <input
          id="scheduled_at"
          type="datetime-local"
          value={scheduledAt}
          onChange={(event) => setScheduledAt(event.target.value)}
          className={INPUT}
        />
      </Field>
      <Field
        id="inspector_id"
        label="الكاشف"
        error={error?.field("inspector_id") ?? inspectorsError ?? undefined}
      >
        <select
          id="inspector_id"
          value={inspectorId}
          onChange={(event) => setInspectorId(event.target.value)}
          className={INPUT}
        >
          <option value="">اختر الكاشف</option>
          {options.map((inspector) => (
            <option key={inspector.id} value={inspector.id}>
              {inspector.name}
            </option>
          ))}
        </select>
      </Field>
    </FormModal>
  );
}
