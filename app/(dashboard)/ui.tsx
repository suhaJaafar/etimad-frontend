"use client";

import { useEffect, useId, useRef } from "react";
import type { ApiError } from "@/lib/api";
import { useSubmit } from "./hooks";

export const INPUT =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

export const PRIMARY =
  "rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60";

const DANGER =
  "rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60";

export const SECONDARY =
  "rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-60";

export function ErrorBox({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p>;
}

/** A labelled control with its 422 error under it. */
export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-zinc-700">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-zinc-500">{hint}</p>}
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** A text button of a table's row. */
export function RowButton({
  danger = false,
  onClick,
  children,
}: {
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap text-xs hover:underline ${danger ? "text-red-700" : "text-teal-800"}`}
    >
      {children}
    </button>
  );
}

export function Table({ headings, children }: { headings: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-zinc-50 text-zinc-600">
          <tr>
            {headings.map((heading) => (
              <th key={heading} className="whitespace-nowrap px-4 py-2.5 text-right font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Pagination({
  meta,
  disabled = false,
  onPage,
}: {
  meta: { current_page: number; last_page: number; total: number };
  disabled?: boolean;
  onPage: (page: number) => void;
}) {
  const button =
    "rounded-lg border border-zinc-300 bg-white px-3 py-1.5 transition hover:bg-zinc-100 disabled:opacity-50";

  return (
    <div className="mt-4 flex items-center justify-between text-sm text-zinc-600">
      <span>المجموع {meta.total}</span>
      {meta.last_page > 1 && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={disabled || meta.current_page <= 1}
            onClick={() => onPage(Math.min(meta.current_page - 1, meta.last_page))}
            className={button}
          >
            السابق
          </button>
          <span>
            صفحة {meta.current_page} من {meta.last_page}
          </span>
          <button
            type="button"
            disabled={disabled || meta.current_page >= meta.last_page}
            onClick={() => onPage(meta.current_page + 1)}
            className={button}
          >
            التالي
          </button>
        </div>
      )}
    </div>
  );
}

/** Mounted while open. */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();

    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={onClose}
      className="m-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 text-zinc-900 shadow-xl backdrop:bg-black/40"
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

/** A form in a modal. An error of none of `fields` is shown above the buttons. */
export function FormModal({
  title,
  fields,
  error,
  submitting,
  submitLabel = "حفظ",
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  /** The names of the fields that show their own error. */
  fields: string[];
  error: ApiError | null;
  submitting: boolean;
  submitLabel?: string;
  onSubmit: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="mt-5 flex flex-col gap-4"
      >
        {children}
        {error && !fields.some((name) => error.field(name)) && <ErrorBox>{error.message}</ErrorBox>}
        <div className="flex gap-2">
          <button type="submit" disabled={submitting} className={PRIMARY}>
            {submitting ? "جارٍ الحفظ…" : submitLabel}
          </button>
          <button type="button" disabled={submitting} onClick={onClose} className={SECONDARY}>
            إلغاء
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmModal({
  title,
  confirmLabel,
  send,
  onDone,
  onClose,
  children,
}: {
  title: string;
  confirmLabel: string;
  send: () => Promise<unknown>;
  onDone: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { submitting, error, submit } = useSubmit();

  return (
    <Modal title={title} onClose={onClose}>
      <p className="mt-3 text-sm leading-6 text-zinc-600">{children}</p>
      {error && <ErrorBox>{error.message}</ErrorBox>}
      {/* Cancel comes first, so it is what the dialog focuses and Enter alone confirms nothing. */}
      <div className="mt-5 flex flex-row-reverse justify-end gap-2">
        <button type="button" disabled={submitting} onClick={onClose} className={SECONDARY}>
          إلغاء
        </button>
        <button type="button" disabled={submitting} onClick={() => submit(send, onDone)} className={DANGER}>
          {submitting ? "جارٍ التنفيذ…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
