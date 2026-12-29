"use client";

import { useState } from "react";
import { type Application, type Inspection, api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useSubmit } from "../../hooks";
import VisitForm from "../../inspections/visit-form";
import { useSession } from "../../session";
import { ErrorBox, Field, INPUT, PRIMARY, SECONDARY } from "../../ui";

/** The API takes this many photos at a time. */
const PHOTOS_PER_UPLOAD = 5;

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-zinc-900">{children || "—"}</dd>
    </div>
  );
}

function Photos({
  applicationId,
  inspection,
  editable,
  onChanged,
}: {
  applicationId: number;
  inspection: Inspection;
  editable: boolean;
  onChanged: (application: Application) => void;
}) {
  const { submitting, error, submit } = useSubmit();

  function upload(files: File[]) {
    submit(
      async () => {
        for (let start = 0; start < files.length; start += PHOTOS_PER_UPLOAD) {
          onChanged(await api.addInspectionPhotos(applicationId, files.slice(start, start + PHOTOS_PER_UPLOAD)));
        }
      },
      () => {},
    );
  }

  return (
    <div className="mt-5">
      <h3 className="text-sm font-medium text-zinc-700">
        صور الكشف ({inspection.photos.length}
        {editable && ` من ${inspection.max_photos}`})
      </h3>

      {inspection.photos.length > 0 && (
        <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {inspection.photos.map((photo) => (
            <li key={photo.id}>
              <a href={photo.url} target="_blank" rel="noreferrer">
                {/* A signed link of the API that changes every time, so there is nothing for next/image to keep. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.name}
                  loading="lazy"
                  className="aspect-square w-full rounded-lg border border-zinc-200 bg-zinc-50 object-cover text-xs text-zinc-500"
                />
              </a>
              {editable && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    submit(async () => onChanged(await api.removeInspectionPhoto(applicationId, photo.id)), () => {})
                  }
                  className="mt-1 text-xs text-red-700 hover:underline disabled:opacity-60"
                >
                  حذف
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {editable && inspection.photos.length < inspection.max_photos && (
        <label className={`${SECONDARY} mt-3 inline-block cursor-pointer focus-within:ring-2 focus-within:ring-teal-600/40`}>
          {submitting ? "جارٍ الحفظ…" : "إضافة صور"}
          <input
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.heic,.heif"
            disabled={submitting}
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              // So the same files can be chosen again after an error.
              event.target.value = "";
              if (files.length > 0) upload(files);
            }}
            className="sr-only"
          />
        </label>
      )}
      {editable && <p className="mt-1.5 text-xs text-zinc-500">JPG أو PNG أو WebP أو HEIC، 10 ميغابايت للصورة.</p>}
      {/* The errors are per photo (photos.0), so the first one is shown. */}
      {error && <ErrorBox>{Object.values(error.errors)[0]?.[0] ?? error.message}</ErrorBox>}
    </div>
  );
}

/** The inspector's word on the visit. It can't change once filed. */
function ReportForm({
  applicationId,
  hasPhotos,
  onChanged,
}: {
  applicationId: number;
  hasPhotos: boolean;
  onChanged: (application: Application) => void;
}) {
  const { submitting, error, submit } = useSubmit();
  const [recommended, setRecommended] = useState<boolean | null>(null);
  const [notes, setNotes] = useState("");
  const fieldError = error?.field("recommended") ?? error?.field("notes");

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (recommended === null) return;
        submit(async () => onChanged(await api.fileReport(applicationId, recommended, notes.trim())), () => {});
      }}
      className="mt-6 flex max-w-md flex-col gap-4 border-t border-zinc-100 pt-5"
    >
      <h3 className="font-medium text-zinc-800">تقرير الكشف</h3>

      <fieldset>
        <legend className="text-sm font-medium text-zinc-700">هل توصي بقبول الطلب؟</legend>
        <div className="mt-2 flex gap-6">
          {[
            { value: true, label: "أوصي بالقبول" },
            { value: false, label: "لا أوصي بالقبول" },
          ].map(({ value, label }) => (
            <label key={label} className="flex items-center gap-2 text-sm text-zinc-800">
              <input
                type="radio"
                name="recommended"
                checked={recommended === value}
                onChange={() => setRecommended(value)}
                className="size-4 accent-teal-700"
              />
              {label}
            </label>
          ))}
        </div>
        {error?.field("recommended") && (
          <p className="mt-1.5 text-sm text-red-600">{error.field("recommended")}</p>
        )}
      </fieldset>

      <Field id="report-notes" label="ملاحظات (اختيارية)" hint="يراها الموظفون فقط." error={error?.field("notes")}>
        <textarea
          id="report-notes"
          rows={3}
          maxLength={2000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className={INPUT}
        />
      </Field>

      <p className="text-sm text-zinc-600">
        {hasPhotos ? "لا يمكن تعديل الصور أو التقرير بعد تقديمه." : "أضف صورة واحدة على الأقل قبل تقديم التقرير."}
      </p>
      {error && !fieldError && <ErrorBox>{error.message}</ErrorBox>}

      <div>
        <button type="submit" disabled={submitting || !hasPhotos || recommended === null} className={PRIMARY}>
          {submitting ? "جارٍ الحفظ…" : "تقديم التقرير"}
        </button>
      </div>
    </form>
  );
}

/** The site visit of the application: set it, move it, and file its report with the photos. */
export default function InspectionSection({
  application,
  onChanged,
}: {
  application: Application;
  onChanged: (application: Application) => void;
}) {
  const { account, can } = useSession();
  const [editing, setEditing] = useState(false);

  const { inspection } = application;
  const canSchedule =
    can("inspections.schedule") && (inspection ? !inspection.is_reported : Number(application.status) === 4);
  // The report is the assigned inspector's to make, or the Super Admin's.
  const canReport =
    can("inspections.report") &&
    inspection !== null &&
    !inspection.is_reported &&
    (account?.is_owner || inspection.inspector?.id === account?.id);

  if (!inspection && !canSchedule) return null;

  return (
    <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-zinc-800">الكشف الموقعي</h2>
        {canSchedule && (
          <button type="button" onClick={() => setEditing(true)} className={inspection ? SECONDARY : PRIMARY}>
            {inspection ? "تعديل الموعد" : "تحديد موعد كشف"}
          </button>
        )}
      </div>

      {inspection ? (
        <>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Item label="الموعد">{formatDateTime(inspection.scheduled_at)}</Item>
            <Item label="الكاشف">{inspection.inspector?.name}</Item>
            <Item label="النتيجة">
              {!inspection.is_reported ? "لم يُقدَّم التقرير بعد" : inspection.recommended ? "موصى به" : "غير موصى به"}
            </Item>
            {inspection.reported_at && <Item label="قُدّم التقرير في">{formatDateTime(inspection.reported_at)}</Item>}
            {inspection.notes && <Item label="ملاحظات الكاشف">{inspection.notes}</Item>}
          </dl>
          {(canReport || inspection.photos.length > 0) && (
            <Photos
              applicationId={application.id}
              inspection={inspection}
              editable={canReport}
              onChanged={onChanged}
            />
          )}
          {canReport && (
            <ReportForm
              applicationId={application.id}
              hasPhotos={inspection.photos.length > 0}
              onChanged={onChanged}
            />
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-zinc-600">الطلب مكتمل وينتظر تحديد موعد الكشف.</p>
      )}

      {editing && (
        <VisitForm
          application={application}
          visit={inspection}
          onDone={(saved) => {
            setEditing(false);
            onChanged(saved);
          }}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
