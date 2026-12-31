import { CHANNELS, FEEDBACK_STATUSES, ISSUE_STATUSES, SEVERITIES, THEMES } from "@/db/schema";

// Checks form input on the server. The demo link is public, so every length is capped.

export type FieldErrors = Record<string, string>;
export type Parsed<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

export const LIMITS = { long: 1000, short: 300, name: 80, callIds: 10, callId: 40 };

class Reader {
  errors: FieldErrors = {};
  constructor(private data: FormData) {}

  text(key: string, max: number, missing?: string): string {
    const raw = this.data.get(key);
    const value = typeof raw === "string" ? raw.replaceAll("\r\n", "\n").trim() : "";
    if (!value && missing) this.errors[key] = missing;
    else if (value.length > max) this.errors[key] = `Keep this under ${max} characters. It is ${value.length} now.`;
    return value;
  }

  choice<T extends string>(key: string, options: readonly T[]): T {
    const value = options.find((o) => o === this.data.get(key));
    if (!value) this.errors[key] = "Choose one of the options.";
    return value ?? options[0];
  }

  pastDate(key: string, today: string): string {
    const value = this.text(key, 10, "Choose a date.");
    if (this.errors[key]) return value;
    const time = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
      this.errors[key] = "Enter a real date.";
    } else if (value > today) this.errors[key] = "The date cannot be in the future.";
    return value;
  }

  done<T>(value: T): Parsed<T> {
    return Object.keys(this.errors).length ? { ok: false, errors: this.errors } : { ok: true, value };
  }
}

export function parseCheckIn(data: FormData, today: string) {
  const r = new Reader(data);
  return r.done({
    accountId: r.text("accountId", 100, "Choose an account."),
    date: r.pastDate("date", today),
    channel: r.choice("channel", CHANNELS),
    summary: r.text("summary", LIMITS.long, "Write what you talked about."),
    nextStep: r.text("nextStep", LIMITS.short, "Write what happens next."),
  });
}

export function parseIssue(data: FormData, today: string) {
  const r = new Reader(data);
  const ids = [...new Set(r.text("exampleCallIds", LIMITS.long).split(/[\s,;]+/).filter(Boolean))];
  if (ids.length > LIMITS.callIds) r.errors.exampleCallIds = `Give at most ${LIMITS.callIds} call IDs.`;
  else if (ids.some((id) => id.length > LIMITS.callId)) {
    r.errors.exampleCallIds = "One of these is too long. Separate the IDs with commas.";
  }
  return r.done({
    accountId: r.text("accountId", 100, "Choose an account."),
    severity: r.choice("severity", SEVERITIES),
    description: r.text("description", LIMITS.long, "Write what the customer saw."),
    startedAt: r.pastDate("startedAt", today),
    exampleCallIds: ids,
    alreadyChecked: r.text("alreadyChecked", LIMITS.long, "Write what you checked, even if it was only one call."),
  });
}

export function parseIssueUpdate(data: FormData) {
  const r = new Reader(data);
  return r.done({
    id: Number(r.text("id", 20, "Missing issue.")),
    status: r.choice("status", ISSUE_STATUSES),
    notes: r.text("notes", LIMITS.long),
  });
}

export function parseFeedback(data: FormData) {
  const r = new Reader(data);
  return r.done({
    accountId: r.text("accountId", 100, "Choose an account."),
    quote: r.text("quote", LIMITS.short, "Write what they said."),
    saidBy: r.text("saidBy", LIMITS.name, "Write the role of the person who said it."),
    theme: r.choice("theme", THEMES),
    severity: r.choice("severity", SEVERITIES),
  });
}

export function parseFeedbackStatus(data: FormData) {
  const r = new Reader(data);
  return r.done({ id: Number(r.text("id", 20, "Missing feedback.")), status: r.choice("status", FEEDBACK_STATUSES) });
}
