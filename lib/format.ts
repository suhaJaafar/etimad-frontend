const DATE = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { dateStyle: "medium", timeZone: "Asia/Baghdad" });

const DATE_TIME = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Baghdad",
});

export function formatDate(value: string | null): string {
  return value ? DATE.format(new Date(value)) : "—";
}

export function formatDateTime(value: string | null): string {
  return value ? DATE_TIME.format(new Date(value)) : "—";
}

/** The day and time in Baghdad as a `datetime-local` input takes them: 2026-12-30T10:00. */
export function toDateTimeInput(value: string): string {
  return new Date(value).toLocaleString("sv-SE", { timeZone: "Asia/Baghdad" }).slice(0, 16).replace(" ", "T");
}

/** Whether the day of the visit passed, in Baghdad. */
export function isDayPassed(value: string): boolean {
  return toDateTimeInput(value).slice(0, 10) < toDateTimeInput(new Date().toISOString()).slice(0, 10);
}
