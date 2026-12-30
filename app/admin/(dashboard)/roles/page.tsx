"use client";

import { useState } from "react";
import { type Role, api } from "@/lib/api";
import { PERMISSION_ACTIONS, PERMISSION_MODULES } from "@/lib/labels";
import Badge from "../badge";
import { useLoad, useSubmit } from "../hooks";
import { useSession } from "../session";
import { ConfirmModal, ErrorBox, Field, FormModal, INPUT, PRIMARY, RowButton } from "../ui";

/** The permissions by module, in the order given: `roles.view` is the action `view` of the module `roles`. */
function byModule(permissions: string[]): [string, string[]][] {
  const modules = new Map<string, string[]>();

  for (const permission of permissions) {
    const [name, action] = permission.split(".");
    modules.set(name, [...(modules.get(name) ?? []), action]);
  }

  return [...modules];
}

function RoleForm({
  role,
  permissions,
  onDone,
  onClose,
}: {
  /** Null to add one. */
  role: Role | null;
  permissions: string[];
  onDone: () => void;
  onClose: () => void;
}) {
  const { submitting, error, submit } = useSubmit();
  const [name, setName] = useState(role?.name ?? "");
  const [granted, setGranted] = useState<string[]>(role?.permissions ?? []);

  function toggle(module: string, action: string, checked: boolean) {
    const permission = `${module}.${action}`;
    const view = `${module}.view`;

    // Any action of a module grants its view with it, as the API does.
    setGranted((current) =>
      checked ? [...new Set([...current, view, permission])] : current.filter((item) => item !== permission),
    );
  }

  return (
    <FormModal
      title={role ? "تعديل الدور" : "إضافة دور"}
      fields={["name", "permissions"]}
      error={error}
      submitting={submitting}
      onSubmit={() => submit(() => api.saveRole(role?.id ?? null, { name, permissions: granted }), onDone)}
      onClose={onClose}
    >
      <Field id="name" label="اسم الدور" error={error?.field("name")}>
        <input id="name" value={name} onChange={(event) => setName(event.target.value)} className={INPUT} />
      </Field>

      <div>
        <p className="text-sm font-medium text-zinc-700">الصلاحيات</p>
        {byModule(permissions).map(([module, actions]) => (
          <fieldset key={module} className="mt-3 rounded-lg border border-zinc-200 px-3 pb-3">
            <legend className="px-1 text-sm text-zinc-600">{PERMISSION_MODULES[module] ?? module}</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {actions.map((action) => (
                <label key={action} className="flex items-center gap-2 text-sm text-zinc-800">
                  <input
                    type="checkbox"
                    checked={granted.includes(`${module}.${action}`)}
                    disabled={
                      action === "view" &&
                      actions.some((other) => other !== "view" && granted.includes(`${module}.${other}`))
                    }
                    onChange={(event) => toggle(module, action, event.target.checked)}
                    className="size-4 accent-teal-700"
                  />
                  {PERMISSION_ACTIONS[action] ?? action}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {error?.field("permissions") && <p className="mt-1.5 text-sm text-red-600">{error.field("permissions")}</p>}
      </div>
    </FormModal>
  );
}

export default function RolesPage() {
  const { can } = useSession();
  const allowed = can("roles.view");
  const { data: roles, error, reload } = useLoad(api.roles, allowed);
  const { data: permissions, error: permissionsError } = useLoad(api.allPermissions, allowed);
  const [form, setForm] = useState<{ role: Role | null } | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);

  if (!allowed) return <p className="text-sm text-zinc-500">لا تملك صلاحية الاطلاع على هذه الصفحة.</p>;

  const failed = error ?? permissionsError;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zinc-900">الأدوار والصلاحيات</h1>
        {can("roles.create") && permissions && (
          <button type="button" onClick={() => setForm({ role: null })} className={PRIMARY}>
            إضافة دور
          </button>
        )}
      </div>

      {failed && <ErrorBox>{failed}</ErrorBox>}
      {!roles && !error && <p className="mt-4 text-sm text-zinc-500">جارٍ التحميل…</p>}

      <ul className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {roles?.map((role) => (
          <li key={role.id} className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-semibold text-zinc-900">
                <bdi>{role.name}</bdi>
              </h2>
              {role.is_locked && <Badge tone="zinc">ثابت</Badge>}
              <span className="text-xs text-zinc-500">الموظفون: {role.users_count ?? 0}</span>
              {!role.is_locked && (
                <div className="ms-auto flex gap-4">
                  {can("roles.edit") && permissions && (
                    <RowButton onClick={() => setForm({ role })}>تعديل</RowButton>
                  )}
                  {can("roles.delete") && role.users_count === 0 && (
                    <RowButton danger onClick={() => setDeleting(role)}>
                      حذف
                    </RowButton>
                  )}
                </div>
              )}
            </div>

            <dl className="mt-3 flex flex-col gap-1 text-sm">
              {role.is_locked ? (
                <p className="text-zinc-600">كل الصلاحيات.</p>
              ) : (
                byModule(role.permissions).map(([module, actions]) => (
                  <div key={module} className="flex gap-2">
                    <dt className="shrink-0 text-zinc-500">{PERMISSION_MODULES[module] ?? module}:</dt>
                    <dd className="text-zinc-800">
                      {actions.map((action) => PERMISSION_ACTIONS[action] ?? action).join("، ")}
                    </dd>
                  </div>
                ))
              )}
              {!role.is_locked && role.permissions.length === 0 && <p className="text-zinc-500">بلا صلاحيات.</p>}
            </dl>
          </li>
        ))}
      </ul>

      {form && permissions && (
        <RoleForm
          role={form.role}
          permissions={permissions}
          onDone={() => {
            setForm(null);
            reload();
          }}
          onClose={() => setForm(null)}
        />
      )}
      {deleting && (
        <ConfirmModal
          title="حذف الدور"
          confirmLabel="حذف الدور"
          send={() => api.deleteRole(deleting.id)}
          onDone={() => {
            setDeleting(null);
            reload();
          }}
          onClose={() => setDeleting(null)}
        >
          سيُحذف الدور «{deleting.name}» نهائياً.
        </ConfirmModal>
      )}
    </div>
  );
}
