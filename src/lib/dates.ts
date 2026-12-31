// Calendar-date helpers. Dates are YYYY-MM-DD strings in India time, so
// "days since" never shifts with the server's own time zone.

const DAY_MS = 86_400_000;

export function todayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

/** Monday of the most recent full Monday-to-Sunday week before `today`. */
export function lastFullWeekStart(today: string): string {
  const sinceMonday = (new Date(Date.parse(today)).getUTCDay() + 6) % 7;
  return addDays(today, -sinceMonday - 7);
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.parse(date)));
}
