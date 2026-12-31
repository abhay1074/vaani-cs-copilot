import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Dates are stored as YYYY-MM-DD text.

export const USE_CASES = [
  "Outbound sales",
  "Education admissions",
  "Inbound sales",
  "Candidate screening",
  "Payment reminders",
] as const;
export const CALL_DIRECTIONS = ["outbound", "inbound", "both"] as const;
export const CHANNELS = ["call", "WhatsApp", "email", "meeting"] as const;
export const SEVERITIES = ["low", "medium", "high"] as const;
export const ISSUE_STATUSES = ["New", "With FDE", "Fixed", "Confirmed with customer"] as const;
export const THEMES = [
  "Latency",
  "Accent / dialect",
  "Integration",
  "Reporting",
  "Pricing",
  "Language support",
  "Other",
] as const;
export const FEEDBACK_STATUSES = [
  "New",
  "Shared with product",
  "Planned",
  "Shipped",
  "Told the customer",
] as const;
export const GROWTH_STAGES = [
  "Idea",
  "Discussed with customer",
  "Proposal sent",
  "Won",
  "Not now",
] as const;

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  useCase: text("use_case", { enum: USE_CASES }).notNull(),
  // Needed by the "outbound only" growth rule.
  callDirection: text("call_direction", { enum: CALL_DIRECTIONS }).notNull(),
  languages: text("languages", { mode: "json" }).$type<string[]>().notNull(),
  goLiveDate: text("go_live_date").notNull(),
  repeatCallers: integer("repeat_callers", { mode: "boolean" }).notNull(),
  owner: text("owner").notNull(),
});

const accountId = () =>
  text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" });

export const weeklyMetrics = sqliteTable(
  "weekly_metrics",
  {
    accountId: accountId(),
    weekStart: text("week_start").notNull(),
    calls: integer("calls").notNull(),
    answeredPct: integer("answered_pct").notNull(),
    handoffPct: integer("handoff_pct").notNull(),
    avgCallSeconds: integer("avg_call_seconds").notNull(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.weekStart] })],
);

export const checkIns = sqliteTable(
  "check_ins",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountId: accountId(),
    date: text("date").notNull(),
    channel: text("channel", { enum: CHANNELS }).notNull(),
    summary: text("summary").notNull(),
    nextStep: text("next_step").notNull(),
    owner: text("owner").notNull(),
  },
  (t) => [index("check_ins_account_idx").on(t.accountId, t.date)],
);

export const issues = sqliteTable("issues", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: accountId(),
  severity: text("severity", { enum: SEVERITIES }).notNull(),
  description: text("description").notNull(),
  startedAt: text("started_at").notNull(),
  exampleCallIds: text("example_call_ids", { mode: "json" }).$type<string[]>().notNull(),
  alreadyChecked: text("already_checked").notNull(),
  status: text("status", { enum: ISSUE_STATUSES }).notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: accountId(),
  quote: text("quote").notNull(),
  saidBy: text("said_by").notNull(),
  theme: text("theme", { enum: THEMES }).notNull(),
  severity: text("severity", { enum: SEVERITIES }).notNull(),
  status: text("status", { enum: FEEDBACK_STATUSES }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const growthIdeas = sqliteTable("growth_ideas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: accountId(),
  idea: text("idea").notNull(),
  reason: text("reason").notNull(),
  size: text("size", { enum: SEVERITIES }).notNull(),
  stage: text("stage", { enum: GROWTH_STAGES }).notNull(),
  nextStep: text("next_step").notNull().default(""),
  nextStepDate: text("next_step_date"),
});

export const ruleSettings = sqliteTable("rule_settings", {
  key: text("key").primaryKey(),
  value: integer("value").notNull(),
});
