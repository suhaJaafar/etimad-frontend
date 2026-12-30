/**
 * The one client for the Etimad staff API (/api/admin), signed with the JWT kept in this browser.
 * The token is valid for 60 minutes and is never refreshed, so any 401 ends the session and goes to /admin/login.
 */

const BASE_URL = `${process.env.NEXT_PUBLIC_API_URL ?? ""}/admin`;
const TOKEN_KEY = "etimad.admin.token";
const ACCOUNT_KEY = "etimad.admin.account";

export type Account = {
  id: number;
  name: string;
  email: string;
  /** The Super Admin: known from `api.me`, not from the sign-in. */
  is_owner?: boolean;
};

export type LateReason =
  | "incomplete_too_long"
  | "review_too_long"
  | "complete_not_scheduled"
  | "inspection_overdue"
  | "decision_too_long";

export type Problem =
  | "rejected_document"
  | "expired_document"
  | "inspection_not_recommended";

export type MissingDocument = {
  document_type: { id: number; name: string; applies_to: number | null };
  count: number;
};

/** GET /admin/dashboard — answers with the numbers themselves, not wrapped in `data`. */
export type Statistics = {
  late_after_days: number;
  total: number;
  /** Keyed by the status value, 1 through 9, zeros included. */
  by_status: Record<string, number>;
  /** Keyed by the type value: 1 a company, 2 an office. */
  by_type: Record<string, number>;
  late: { total: number; reasons: Record<LateReason, number> };
  problems: { total: number; problems: Record<Problem, number> };
  missing_documents: MissingDocument[];
};

export type Governorate = { id: number; name_ar: string };

export type DocumentType = {
  id: number;
  name: string;
  /** The instruction the applicant reads. */
  description: string | null;
  /** 1 companies, 2 offices, null both. */
  applies_to: number | null;
  is_required: boolean;
  has_expiry: boolean;
  sort_order: number;
  is_active: boolean;
  /** How many were uploaded: with any, it can only be deactivated. */
  documents_count?: number;
};

export type DocumentTypeBody = {
  name: string;
  description: string | null;
  applies_to: number | null;
  is_required: boolean;
  has_expiry: boolean;
  sort_order: number | null;
  is_active: boolean;
};

export type Role = {
  id: number;
  name: string;
  /** The Super Admin role, which can't be changed or deleted. */
  is_locked: boolean;
  users_count?: number;
  permissions: string[];
};

/** The staff (`admins`) and the applicants (`users`) are managed by the same routes. */
export type AccountKind = "admins" | "users";

export type AccountRow = {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  /** Applicants only. */
  phone?: string | null;
  /** Staff only: the Super Admin, who keeps their role and can't be deactivated or deleted. */
  is_owner?: boolean;
  /** Staff only. */
  role?: { id: number; name: string } | null;
};

export type AccountBody = {
  name: string;
  email: string;
  phone?: string;
  role_id?: number | null;
  password?: string;
  password_confirmation?: string;
};

/** A line of GET /admin/applications, with the fields the list shows. */
export type ApplicationRow = {
  id: number;
  type: number;
  status: number;
  source: number;
  name: string;
  owner_name: string | null;
  phone: string | null;
  governorate?: Governorate | null;
  pending_documents_count?: number;
  late?: LateReason[];
  problems?: Problem[];
  submitted_at: string | null;
};

export type ApplicationList = {
  data: ApplicationRow[];
  meta: { current_page: number; last_page: number; total: number };
  /** Keyed by the status value: the number in each under the other filters. */
  counts: Record<string, number>;
};

export type Person = { id: number; name: string };

export type DocumentFile = { id: number; name: string; mime_type: string; size: number; url: string };

/** The automatic check of a document: a suggestion, never a decision. The staff's fields come once it is done. */
export type Analysis = {
  /** 1 pending, 2 done, 3 failed. */
  status: number;
  verdict: number | null;
  suggested_expires_on?: string | null;
  /** Null when no name was read. */
  name_matches?: boolean | null;
  person_names?: string[] | null;
  organization_names?: string[] | null;
  fields?: { label: string; value: string }[] | null;
  note?: string | null;
};

export type ApplicationDocument = {
  id: number;
  /** 1 pending, 2 verified, 3 rejected, 4 expired. */
  status: number;
  expires_on: string | null;
  rejection_reason: number | null;
  rejection_note: string | null;
  reviewed_by?: Person | null;
  reviewed_at: string | null;
  files: DocumentFile[];
  analysis: Analysis | null;
};

export type ChecklistLine = {
  document_type: { id: number; name: string; description: string | null; has_expiry: boolean };
  is_required: boolean;
  /** Null when nothing was uploaded. */
  document: ApplicationDocument | null;
};

/** The site visit of an application, one per application. */
export type Inspection = {
  scheduled_at: string;
  is_reported: boolean;
  reported_at: string | null;
  inspector?: Person | null;
  recommended: boolean | null;
  notes: string | null;
  max_photos: number;
  photos: DocumentFile[];
};

/** A line of GET /admin/inspections: the visit with the place to go to. */
export type InspectionRow = Omit<Inspection, "photos"> & {
  id: number;
  photos_count: number;
  application: {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    landmark: string | null;
    latitude: number | string | null;
    longitude: number | string | null;
    governorate: Governorate | null;
  };
};

export type InspectionList = {
  data: InspectionRow[];
  meta: { current_page: number; last_page: number; total: number };
};

/** `scheduled_at` is the time in Baghdad, without an offset. */
export type VisitBody = { inspector_id?: number | null; scheduled_at?: string | null };

/** GET /admin/applications/{id} */
export type Application = ApplicationRow & {
  address: string | null;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  user?: { id: number; name: string; email: string; phone: string | null } | null;
  created_by?: Person | null;
  documents: ChecklistLine[];
  inspection: Inspection | null;
  decision: { approved: boolean; note: string | null; decided_at: string; decided_by?: Person | null } | null;
};

export type Decision = "approved" | "rejected";

/** A failed answer: Laravel's `message`, plus `errors` per field for a 422. */
export class ApiError extends Error {
  readonly status: number;
  readonly errors: Record<string, string[]>;

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }

  /** The first error of a field, to show under it. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;

  return window.localStorage.getItem(TOKEN_KEY);
}

export function getAccount(): Account | null {
  if (typeof window === "undefined") return null;

  const stored = window.localStorage.getItem(ACCOUNT_KEY);
  if (!stored) return null;

  try {
    return JSON.parse(stored) as Account;
  } catch {
    return null;
  }
}

function saveSession(token: string, account: Account): void {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;

  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(ACCOUNT_KEY);
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Off for the public routes, so a wrong password doesn't read as an ended session. */
  auth?: boolean;
};

async function request<T>(path: string, { method = "GET", body, auth = true }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };

  // The browser sets the type of a form with files itself, with its boundary.
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "تعذّر الاتصال بالخادم، تحقق من الاتصال وحاول من جديد.");
  }

  if (auth && response.status === 401) {
    clearSession();
    // A full load, so nothing of the ended session is left behind.
    if (typeof window !== "undefined") window.location.replace(new URL("/admin/login", window.location.origin));

    throw new ApiError(401, "انتهت الجلسة، سجّل الدخول من جديد.");
  }

  const payload = (await response.json().catch(() => null)) as
    | { message?: string; errors?: Record<string, string[]> }
    | null;

  if (!response.ok) {
    throw new ApiError(response.status, payload?.message ?? "حدث خطأ غير متوقع.", payload?.errors ?? {});
  }

  return payload as T;
}

export const api = {
  /** Signs in and keeps the token in this browser. A wrong email or password answers 422 under its field. */
  async login(email: string, password: string): Promise<Account> {
    const { data } = await request<{ data: { token: string; user: Account } }>("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });

    saveSession(data.token, data.user);

    return data.user;
  },

  /** Ends the session here whatever the API answers. */
  async logout(): Promise<void> {
    try {
      await request<{ message: string }>("/auth/logout", { method: "POST" });
    } finally {
      clearSession();
    }
  },

  me(): Promise<Account> {
    return request<Account>("/auth/me");
  },

  /** The permission names the signed-in staff member passes, to show or hide the pages and the buttons. */
  async permissions(): Promise<string[]> {
    const { data } = await request<{ data: string[] }>("/me/permissions");

    return data;
  },

  statistics(): Promise<Statistics> {
    return request<Statistics>("/dashboard");
  },

  /** `query` is a query string of the filters, such as `status=2&late=any`. */
  applications(query: string): Promise<ApplicationList> {
    return request<ApplicationList>(`/applications${query && `?${query}`}`);
  },

  application(id: string | number): Promise<Application> {
    return request<Application>(`/applications/${encodeURIComponent(id)}`);
  },

  /** Answers with the whole application, since its status follows its documents. */
  async verifyDocument(id: number, documentId: number, expiresOn: string | null): Promise<Application> {
    const { data } = await request<{ data: Application }>(`/applications/${id}/documents/${documentId}/verify`, {
      method: "POST",
      body: { expires_on: expiresOn },
    });

    return data;
  },

  /** Answers with the whole application, as verifying does. */
  async rejectDocument(id: number, documentId: number, reason: string, note: string): Promise<Application> {
    const { data } = await request<{ data: Application }>(`/applications/${id}/documents/${documentId}/reject`, {
      method: "POST",
      body: { reason: reason || null, note: note || null },
    });

    return data;
  },

  /** The visits in date order. `query` is a query string of the filters, such as `mine=1&reported=0`. */
  inspections(query: string): Promise<InspectionList> {
    return request<InspectionList>(`/inspections${query && `?${query}`}`);
  },

  /** The active staff who can inspect. Needs `inspections.schedule`. */
  async inspectors(): Promise<Person[]> {
    const { data } = await request<{ data: Person[] }>("/inspectors");

    return data;
  },

  /** Sets the visit of a complete application, or moves the one it has. */
  async saveVisit(applicationId: number, isNew: boolean, body: VisitBody): Promise<Application> {
    const { data } = await request<{ data: Application }>(`/applications/${applicationId}/inspection`, {
      method: isNew ? "POST" : "PUT",
      body,
    });

    return data;
  },

  /** At most 5 photos at a time. */
  async addInspectionPhotos(applicationId: number, photos: File[]): Promise<Application> {
    const body = new FormData();
    photos.forEach((photo) => body.append("photos[]", photo));

    const { data } = await request<{ data: Application }>(`/applications/${applicationId}/inspection/photos`, {
      method: "POST",
      body,
    });

    return data;
  },

  async removeInspectionPhoto(applicationId: number, photoId: number): Promise<Application> {
    const { data } = await request<{ data: Application }>(
      `/applications/${applicationId}/inspection/photos/${photoId}`,
      { method: "DELETE" },
    );

    return data;
  },

  /** Nothing about the visit changes after its report. */
  async fileReport(applicationId: number, recommended: boolean, notes: string): Promise<Application> {
    const { data } = await request<{ data: Application }>(`/applications/${applicationId}/inspection/report`, {
      method: "POST",
      body: { recommended, notes: notes || null },
    });

    return data;
  },

  /** Passes an inspected application on to the approver. */
  async sendForDecision(id: number): Promise<Application> {
    const { data } = await request<{ data: Application }>(`/applications/${id}/send-for-decision`, { method: "POST" });

    return data;
  },

  /** The final decision on an application waiting for it. A rejection needs a note. */
  async decide(id: number, decision: Decision, note: string): Promise<Application> {
    const { data } = await request<{ data: Application }>(`/applications/${id}/decision`, {
      method: "POST",
      body: { decision, note: note || null },
    });

    return data;
  },

  async governorates(): Promise<Governorate[]> {
    const { data } = await request<{ data: Governorate[] }>("/governorates");

    return data;
  },

  /** Needs `document_types.view`. */
  async documentTypes(): Promise<DocumentType[]> {
    const { data } = await request<{ data: DocumentType[] }>("/document-types");

    return data;
  },

  async saveDocumentType(id: number | null, body: DocumentTypeBody): Promise<void> {
    await request(id === null ? "/document-types" : `/document-types/${id}`, { method: id === null ? "POST" : "PUT", body });
  },

  async deleteDocumentType(id: number): Promise<void> {
    await request(`/document-types/${id}`, { method: "DELETE" });
  },

  /** Needs `roles.view`, as `allPermissions` does. */
  async roles(): Promise<Role[]> {
    const { data } = await request<{ data: Role[] }>("/roles");

    return data;
  },

  /** Every permission a role can grant. */
  async allPermissions(): Promise<string[]> {
    const { data } = await request<{ data: string[] }>("/permissions");

    return data;
  },

  async saveRole(id: number | null, body: { name: string; permissions: string[] }): Promise<void> {
    await request(id === null ? "/roles" : `/roles/${id}`, { method: id === null ? "POST" : "PUT", body });
  },

  async deleteRole(id: number): Promise<void> {
    await request(`/roles/${id}`, { method: "DELETE" });
  },

  async admins(): Promise<AccountRow[]> {
    const { data } = await request<{ data: AccountRow[] }>("/admins");

    return data;
  },

  async users(): Promise<AccountRow[]> {
    const { data } = await request<{ data: AccountRow[] }>("/users");

    return data;
  },

  async saveAccount(kind: AccountKind, id: number | null, body: AccountBody): Promise<void> {
    await request(id === null ? `/${kind}` : `/${kind}/${id}`, { method: id === null ? "POST" : "PUT", body });
  },

  /** Deactivating also signs the account out everywhere. */
  async setAccountActive(kind: AccountKind, id: number, active: boolean): Promise<void> {
    await request(`/${kind}/${id}/${active ? "activate" : "deactivate"}`, { method: "POST" });
  },

  async endAccountSessions(kind: AccountKind, id: number): Promise<void> {
    await request(`/${kind}/${id}/end-sessions`, { method: "POST" });
  },

  /** Also signs the account out everywhere. */
  async setAccountPassword(kind: AccountKind, id: number, password: string, confirmation: string): Promise<void> {
    await request(`/${kind}/${id}/password`, {
      method: "PUT",
      body: { password, password_confirmation: confirmation },
    });
  },

  async deleteAccount(kind: AccountKind, id: number): Promise<void> {
    await request(`/${kind}/${id}`, { method: "DELETE" });
  },
};
