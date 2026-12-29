import type { LateReason, Problem } from "./api";

/** The Arabic names of the API's values, shared by the pages. */
export const STATUSES: Record<string, string> = {
  "1": "مسودة",
  "2": "قيد المراجعة",
  "3": "ناقص",
  "4": "مكتمل",
  "5": "بانتظار الكشف",
  "6": "تم الكشف",
  "7": "بانتظار القرار",
  "8": "مقبول",
  "9": "مرفوض",
};

export const LATE_REASONS: Record<LateReason, string> = {
  incomplete_too_long: "ناقص منذ مدة",
  review_too_long: "مستمسك ينتظر المراجعة",
  complete_not_scheduled: "مكتمل بلا موعد كشف",
  inspection_overdue: "كشف تجاوز موعده بلا تقرير",
  decision_too_long: "ينتظر القرار منذ مدة",
};

export const PROBLEMS: Record<Problem, string> = {
  rejected_document: "مستمسك مرفوض",
  expired_document: "مستمسك منتهي الصلاحية",
  inspection_not_recommended: "كشف غير موصى به",
};

/** The type of one application. */
export const TYPES: Record<string, string> = { "1": "شركة", "2": "مكتب" };

export const SOURCES: Record<string, string> = { "1": "إلكتروني", "2": "حضوري", "3": "ملف ورقي" };

export const DOCUMENT_STATUSES: Record<string, string> = {
  "1": "بانتظار المراجعة",
  "2": "مقبول",
  "3": "مرفوض",
  "4": "منتهي الصلاحية",
};

export const REJECTION_REASONS: Record<string, string> = {
  "1": "غير واضح أو غير مقروء",
  "2": "منتهي الصلاحية",
  "3": "ليس المستمسك المطلوب",
  "4": "تنقصه صفحة أو وجه",
  "5": "الاسم لا يطابق الطلب",
  "6": "سبب آخر",
};

/** What the automatic check of a document suggests. */
export const VERDICTS: Record<string, string> = {
  "1": "يبدو سليماً",
  "2": "غير واضح",
  "3": "ليس المستمسك المطلوب",
  "4": "منتهي الصلاحية",
};

/** The modules and the actions of the permissions, which are named `module.action`. */
export const PERMISSION_MODULES: Record<string, string> = {
  admins: "فريق العمل",
  applications: "الطلبات",
  dashboard: "الإحصائيات",
  document_types: "المستمسكات",
  inspections: "الكشوفات الموقعية",
  roles: "الأدوار والصلاحيات",
  users: "المتقدمون",
};

export const PERMISSION_ACTIONS: Record<string, string> = {
  view: "عرض",
  create: "إضافة",
  edit: "تعديل",
  delete: "حذف",
  review: "مراجعة",
  decide: "القرار النهائي",
  schedule: "تحديد الموعد",
  report: "تقديم التقرير",
};
