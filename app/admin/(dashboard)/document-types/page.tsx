"use client";

import { useState } from "react";
import { type DocumentType, api } from "@/lib/api";
import Badge from "../badge";
import { useLoad, useSubmit } from "../hooks";
import { useSession } from "../session";
import { ConfirmModal, ErrorBox, Field, FormModal, INPUT, PRIMARY, RowButton, Table } from "../ui";

const APPLIES_TO: Record<string, string> = { "": "الشركات والمكاتب", "1": "الشركات", "2": "المكاتب" };

function Check({
  label,
  hint,
  error,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  error?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm text-zinc-800">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="size-4 accent-teal-700"
        />
        {label}
      </label>
      {hint && <p className="ms-6 mt-0.5 text-xs text-zinc-500">{hint}</p>}
      {error && <p className="ms-6 mt-0.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

function DocumentTypeForm({
  documentType,
  nextOrder,
  onDone,
  onClose,
}: {
  /** Null to add one. */
  documentType: DocumentType | null;
  /** The order of an added one, after the others. */
  nextOrder: number;
  onDone: () => void;
  onClose: () => void;
}) {
  const { submitting, error, submit } = useSubmit();
  const [name, setName] = useState(documentType?.name ?? "");
  const [description, setDescription] = useState(documentType?.description ?? "");
  const [appliesTo, setAppliesTo] = useState(String(documentType?.applies_to ?? ""));
  const [sortOrder, setSortOrder] = useState(String(documentType?.sort_order ?? nextOrder));
  const [isRequired, setIsRequired] = useState(documentType?.is_required ?? true);
  const [hasExpiry, setHasExpiry] = useState(documentType?.has_expiry ?? false);
  const [isActive, setIsActive] = useState(documentType?.is_active ?? true);

  function save() {
    submit(
      () =>
        api.saveDocumentType(documentType?.id ?? null, {
          name,
          description: description.trim() || null,
          applies_to: appliesTo ? Number(appliesTo) : null,
          sort_order: sortOrder ? Number(sortOrder) : null,
          is_required: isRequired,
          has_expiry: hasExpiry,
          is_active: isActive,
        }),
      onDone,
    );
  }

  return (
    <FormModal
      title={documentType ? "تعديل المستمسك" : "إضافة مستمسك"}
      fields={["name", "description", "applies_to", "sort_order", "is_required", "has_expiry", "is_active"]}
      error={error}
      submitting={submitting}
      onSubmit={save}
      onClose={onClose}
    >
      <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
        يسري التغيير على الطلبات المقدمة أيضاً، ويُبلَّغ أصحابها إذا صار مستمسك جديد مطلوباً منهم.
      </p>
      <Field id="name" label="الاسم" error={error?.field("name")}>
        <input id="name" value={name} onChange={(event) => setName(event.target.value)} className={INPUT} />
      </Field>
      <Field id="description" label="التعليمات" hint="يقرؤها المتقدم عند الرفع." error={error?.field("description")}>
        <textarea
          id="description"
          rows={3}
          maxLength={1000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={INPUT}
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field id="applies_to" label="يخص" error={error?.field("applies_to")}>
          <select
            id="applies_to"
            value={appliesTo}
            onChange={(event) => setAppliesTo(event.target.value)}
            className={INPUT}
          >
            {["", "1", "2"].map((value) => (
              <option key={value} value={value}>
                {APPLIES_TO[value]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="sort_order" label="الترتيب" error={error?.field("sort_order")}>
          <input
            id="sort_order"
            type="number"
            min={0}
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className={INPUT}
          />
        </Field>
      </div>
      <Check label="مطلوب" error={error?.field("is_required")} checked={isRequired} onChange={setIsRequired} />
      <Check
        label="له تاريخ انتهاء"
        hint="يُدخل الموظف التاريخ عند قبول المستمسك."
        error={error?.field("has_expiry")}
        checked={hasExpiry}
        onChange={setHasExpiry}
      />
      <Check
        label="فعّال"
        hint="المعطّل لا يُطلب من المتقدمين، ويبقى ما رُفع منه."
        error={error?.field("is_active")}
        checked={isActive}
        onChange={setIsActive}
      />
    </FormModal>
  );
}

export default function DocumentTypesPage() {
  const { can } = useSession();
  const allowed = can("document_types.view");
  const canEdit = can("document_types.edit");
  const canDelete = can("document_types.delete");
  const { data: types, error, reload } = useLoad(api.documentTypes, allowed);
  const [form, setForm] = useState<{ documentType: DocumentType | null } | null>(null);
  const [deleting, setDeleting] = useState<DocumentType | null>(null);

  if (!allowed) return <p className="text-sm text-zinc-500">لا تملك صلاحية الاطلاع على هذه الصفحة.</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zinc-900">المستمسكات</h1>
        {can("document_types.create") && types && (
          <button type="button" onClick={() => setForm({ documentType: null })} className={PRIMARY}>
            إضافة مستمسك
          </button>
        )}
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}
      {!types && !error && <p className="mt-4 text-sm text-zinc-500">جارٍ التحميل…</p>}

      {types && (
        <Table
          headings={[
            "الترتيب",
            "المستمسك",
            "يخص",
            "مطلوب",
            "له تاريخ انتهاء",
            "الحالة",
            "المرفوع",
            ...(canEdit || canDelete ? ["الإجراءات"] : []),
          ]}
        >
          {types.map((type) => (
            <tr key={type.id} className="border-t border-zinc-100 align-top">
              <td className="px-4 py-3 text-zinc-500">{type.sort_order}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-zinc-900">{type.name}</p>
                {type.description && <p className="mt-0.5 text-xs text-zinc-500">{type.description}</p>}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-zinc-600">{APPLIES_TO[String(type.applies_to ?? "")]}</td>
              <td className="px-4 py-3 text-zinc-600">{type.is_required ? "نعم" : "لا"}</td>
              <td className="px-4 py-3 text-zinc-600">{type.has_expiry ? "نعم" : "لا"}</td>
              <td className="px-4 py-3">
                <Badge tone={type.is_active ? "teal" : "red"}>{type.is_active ? "فعّال" : "معطّل"}</Badge>
              </td>
              <td className="px-4 py-3 text-zinc-600">{type.documents_count ?? "—"}</td>
              {(canEdit || canDelete) && (
                <td className="px-4 py-3">
                  <div className="flex gap-4">
                    {canEdit && <RowButton onClick={() => setForm({ documentType: type })}>تعديل</RowButton>}
                    {/* One with uploads can only be deactivated. */}
                    {canDelete && type.documents_count === 0 && (
                      <RowButton danger onClick={() => setDeleting(type)}>
                        حذف
                      </RowButton>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
          {types.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-10 text-center text-zinc-500">
                لا توجد مستمسكات.
              </td>
            </tr>
          )}
        </Table>
      )}

      {form && (
        <DocumentTypeForm
          documentType={form.documentType}
          nextOrder={Math.max(0, ...(types ?? []).map((type) => type.sort_order)) + 1}
          onDone={() => {
            setForm(null);
            reload();
          }}
          onClose={() => setForm(null)}
        />
      )}
      {deleting && (
        <ConfirmModal
          title="حذف المستمسك"
          confirmLabel="حذف المستمسك"
          send={() => api.deleteDocumentType(deleting.id)}
          onDone={() => {
            setDeleting(null);
            reload();
          }}
          onClose={() => setDeleting(null)}
        >
          سيُحذف «{deleting.name}» نهائياً، ولن يُطلب من المتقدمين.
        </ConfirmModal>
      )}
    </div>
  );
}
