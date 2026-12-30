"use client";

import { useState } from "react";
import { type AccountKind, type AccountRow, type Role, api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import Badge from "./badge";
import { useLoad, useSubmit } from "./hooks";
import { useSession } from "./session";
import { ConfirmModal, ErrorBox, Field, FormModal, INPUT, PRIMARY, RowButton, Table } from "./ui";

const TEXTS = {
  admins: { title: "فريق العمل", add: "إضافة موظف", edit: "تعديل الموظف", empty: "لا يوجد موظفون مطابقون." },
  users: { title: "المتقدمون", add: "إضافة متقدم", edit: "تعديل المتقدم", empty: "لا يوجد متقدمون مطابقون." },
};

const PASSWORD_HINT = "8 أحرف على الأقل، فيها حروف وأرقام.";

type ConfirmAction = "deactivate" | "end-sessions" | "delete";

type Open =
  | { type: "form"; account: AccountRow | null }
  | { type: "password"; account: AccountRow }
  | { type: "confirm"; action: ConfirmAction; account: AccountRow };

function PasswordFields({
  password,
  confirmation,
  error,
  onPassword,
  onConfirmation,
}: {
  password: string;
  confirmation: string;
  error?: string;
  onPassword: (value: string) => void;
  onConfirmation: (value: string) => void;
}) {
  return (
    <>
      <Field id="password" label="كلمة المرور" hint={PASSWORD_HINT} error={error}>
        <input
          id="password"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={password}
          onChange={(event) => onPassword(event.target.value)}
          className={INPUT}
        />
      </Field>
      <Field id="password_confirmation" label="تأكيد كلمة المرور">
        <input
          id="password_confirmation"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => onConfirmation(event.target.value)}
          className={INPUT}
        />
      </Field>
    </>
  );
}

function AccountForm({
  kind,
  account,
  roles,
  onDone,
  onClose,
}: {
  kind: AccountKind;
  /** Null to add one. */
  account: AccountRow | null;
  roles: Role[];
  onDone: () => void;
  onClose: () => void;
}) {
  const { can } = useSession();
  const { submitting, error, submit } = useSubmit();
  const [name, setName] = useState(account?.name ?? "");
  const [email, setEmail] = useState(account?.email ?? "");
  const [phone, setPhone] = useState(account?.phone ?? "");
  const [roleId, setRoleId] = useState(account?.role ? String(account.role.id) : "");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const isStaff = kind === "admins";
  // The Super Admin keeps their role, and the roles can only be listed with their own permission.
  const picksRole = isStaff && !account?.is_owner && (account === null || can("roles.view"));

  function save() {
    submit(
      () =>
        api.saveAccount(kind, account?.id ?? null, {
          name,
          email,
          ...(isStaff ? {} : { phone }),
          ...(picksRole ? { role_id: roleId ? Number(roleId) : null } : {}),
          ...(account ? {} : { password, password_confirmation: confirmation }),
        }),
      onDone,
    );
  }

  return (
    <FormModal
      title={account ? TEXTS[kind].edit : TEXTS[kind].add}
      fields={["name", "email", ...(isStaff ? [] : ["phone"]), ...(picksRole ? ["role_id"] : []), ...(account ? [] : ["password"])]}
      error={error}
      submitting={submitting}
      onSubmit={save}
      onClose={onClose}
    >
      <Field id="name" label="الاسم" error={error?.field("name")}>
        <input id="name" value={name} onChange={(event) => setName(event.target.value)} className={INPUT} />
      </Field>
      <Field id="email" label="البريد الإلكتروني" error={error?.field("email")}>
        <input
          id="email"
          type="email"
          dir="ltr"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={INPUT}
        />
      </Field>
      {!isStaff && (
        <Field id="phone" label="الهاتف" hint="رقم موبايل عراقي." error={error?.field("phone")}>
          <input
            id="phone"
            type="tel"
            dir="ltr"
            autoComplete="off"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={INPUT}
          />
        </Field>
      )}
      {picksRole && (
        <Field
          id="role_id"
          label="الدور"
          hint={can("roles.view") ? undefined : "تحتاج صلاحية عرض الأدوار لاختيار الدور."}
          error={error?.field("role_id")}
        >
          <select id="role_id" value={roleId} onChange={(event) => setRoleId(event.target.value)} className={INPUT}>
            <option value="">اختر الدور</option>
            {roles
              .filter((role) => !role.is_locked)
              .map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
          </select>
        </Field>
      )}
      {!account && (
        <PasswordFields
          password={password}
          confirmation={confirmation}
          error={error?.field("password")}
          onPassword={setPassword}
          onConfirmation={setConfirmation}
        />
      )}
    </FormModal>
  );
}

function PasswordForm({
  kind,
  account,
  onDone,
  onClose,
}: {
  kind: AccountKind;
  account: AccountRow;
  onDone: () => void;
  onClose: () => void;
}) {
  const { submitting, error, submit } = useSubmit();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  return (
    <FormModal
      title={`كلمة مرور جديدة: ${account.name}`}
      fields={["password"]}
      error={error}
      submitting={submitting}
      onSubmit={() => submit(() => api.setAccountPassword(kind, account.id, password, confirmation), onDone)}
      onClose={onClose}
    >
      <p className="text-sm text-zinc-600">سيُسجَّل خروج الحساب من كل الأجهزة.</p>
      <PasswordFields
        password={password}
        confirmation={confirmation}
        error={error?.field("password")}
        onPassword={setPassword}
        onConfirmation={setConfirmation}
      />
    </FormModal>
  );
}

function Confirm({
  kind,
  action,
  account,
  onDone,
  onClose,
}: {
  kind: AccountKind;
  action: ConfirmAction;
  account: AccountRow;
  onDone: () => void;
  onClose: () => void;
}) {
  const { title, text, send } = {
    deactivate: {
      title: "تعطيل الحساب",
      text: "لن يستطيع الدخول، وسيُسجَّل خروجه من كل الأجهزة. يمكن تفعيله لاحقاً.",
      send: () => api.setAccountActive(kind, account.id, false),
    },
    "end-sessions": {
      title: "إنهاء الجلسات",
      text: "سيُسجَّل خروجه من كل الأجهزة، ويستطيع الدخول من جديد.",
      send: () => api.endAccountSessions(kind, account.id),
    },
    delete: {
      title: "حذف الحساب",
      text:
        kind === "users"
          ? "سيُحذف الحساب وإشعاراته نهائياً، ويبقى طلبه بلا حساب."
          : "سيُحذف الحساب ولن يستطيع الدخول. لا يمكن التراجع من اللوحة.",
      send: () => api.deleteAccount(kind, account.id),
    },
  }[action];

  return (
    <ConfirmModal title={title} confirmLabel={title} send={send} onDone={onDone} onClose={onClose}>
      <span className="font-medium text-zinc-900">{account.name}</span> — {text}
    </ConfirmModal>
  );
}

/** The accounts of the staff or of the applicants: the same page, with a role or a phone. */
export default function Accounts({ kind }: { kind: AccountKind }) {
  const { account: me, can } = useSession();
  const isStaff = kind === "admins";
  const allowed = can(`${kind}.view`);
  const canEdit = can(`${kind}.edit`);
  const canDelete = can(`${kind}.delete`);

  const { data: accounts, error, reload } = useLoad(isStaff ? api.admins : api.users, allowed);
  const { data: roles } = useLoad(api.roles, isStaff && allowed && can("roles.view"));
  const activation = useSubmit();

  const [search, setSearch] = useState("");
  const [roleId, setRoleId] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!allowed) return <p className="text-sm text-zinc-500">لا تملك صلاحية الاطلاع على هذه الصفحة.</p>;

  function show(next: Open) {
    setNotice(null);
    setOpen(next);
  }

  function done(message: string) {
    setOpen(null);
    setNotice(message);
    reload();
  }

  // The API answers with all of them at once, so they are filtered here.
  const term = search.trim().toLowerCase();
  const shown = (accounts ?? []).filter(
    (account) =>
      (!roleId || String(account.role?.id) === roleId) &&
      [account.name, account.email, account.phone ?? ""].some((value) => value.toLowerCase().includes(term)),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zinc-900">{TEXTS[kind].title}</h1>
        {can(`${kind}.create`) && (
          <button type="button" onClick={() => show({ type: "form", account: null })} className={PRIMARY}>
            {TEXTS[kind].add}
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <div className="w-full max-w-xs">
          <input
            type="search"
            aria-label="بحث"
            placeholder={isStaff ? "الاسم أو البريد" : "الاسم أو البريد أو الهاتف"}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={INPUT}
          />
        </div>
        {roles && (
          <div className="w-full max-w-xs">
            <select
              aria-label="الدور"
              value={roleId}
              onChange={(event) => setRoleId(event.target.value)}
              className={INPUT}
            >
              <option value="">كل الأدوار</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {notice && (
        <p role="status" className="mt-4 rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">
          {notice}
        </p>
      )}
      {error && <ErrorBox>{error}</ErrorBox>}
      {activation.error && <ErrorBox>{activation.error.message}</ErrorBox>}
      {!accounts && !error && <p className="mt-4 text-sm text-zinc-500">جارٍ التحميل…</p>}

      {accounts && (
        <>
          <Table
            headings={[
              "الاسم",
              "البريد الإلكتروني",
              isStaff ? "الدور" : "الهاتف",
              "الحالة",
              "أُنشئ في",
              ...(canEdit || canDelete ? ["الإجراءات"] : []),
            ]}
          >
            {shown.map((account) => {
              // Nobody locks themselves out, and the Super Admin always stays.
              const fixed = isStaff && (account.is_owner || account.id === me?.id);

              return (
                <tr key={account.id} className="border-t border-zinc-100">
                  <td className="px-4 py-3 font-medium text-zinc-900">{account.name}</td>
                  <td className="px-4 py-3 text-zinc-600">
                    <bdi>{account.email}</bdi>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
                    <bdi>{(isStaff ? account.role?.name : account.phone) ?? "—"}</bdi>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={account.is_active ? "teal" : "red"}>{account.is_active ? "فعّال" : "معطّل"}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-600">{formatDate(account.created_at)}</td>
                  {(canEdit || canDelete) && (
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {canEdit && (
                          <>
                            <RowButton onClick={() => show({ type: "form", account })}>تعديل</RowButton>
                            <RowButton onClick={() => show({ type: "password", account })}>كلمة المرور</RowButton>
                            <RowButton onClick={() => show({ type: "confirm", action: "end-sessions", account })}>
                              إنهاء الجلسات
                            </RowButton>
                            {!account.is_active && (
                              <RowButton
                                onClick={() => {
                                  if (activation.submitting) return;
                                  setNotice(null);
                                  activation.submit(
                                    () => api.setAccountActive(kind, account.id, true),
                                    () => done(`فُعّل حساب ${account.name}.`),
                                  );
                                }}
                              >
                                تفعيل
                              </RowButton>
                            )}
                            {account.is_active && !fixed && (
                              <RowButton danger onClick={() => show({ type: "confirm", action: "deactivate", account })}>
                                تعطيل
                              </RowButton>
                            )}
                          </>
                        )}
                        {canDelete && !fixed && (
                          <RowButton danger onClick={() => show({ type: "confirm", action: "delete", account })}>
                            حذف
                          </RowButton>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                  {TEXTS[kind].empty}
                </td>
              </tr>
            )}
          </Table>
          <p className="mt-4 text-sm text-zinc-600">المجموع {shown.length}</p>
        </>
      )}

      {open?.type === "form" && (
        <AccountForm
          kind={kind}
          account={open.account}
          roles={roles ?? []}
          onDone={() => done("حُفظ الحساب.")}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.type === "password" && (
        <PasswordForm
          kind={kind}
          account={open.account}
          onDone={() => done(`تغيّرت كلمة مرور ${open.account.name}.`)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.type === "confirm" && (
        <Confirm
          kind={kind}
          action={open.action}
          account={open.account}
          onDone={() =>
            done(
              {
                deactivate: `عُطّل حساب ${open.account.name}.`,
                "end-sessions": `انتهت جلسات ${open.account.name}.`,
                delete: `حُذف حساب ${open.account.name}.`,
              }[open.action],
            )
          }
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
