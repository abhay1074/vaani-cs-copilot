import { asc, desc, eq } from "drizzle-orm";
import { daysBetween, todayIST } from "@/lib/dates";
import { evaluateAccount, isOpenFeedback } from "@/lib/scoring";
import { getDb, type Db } from "./index";
import { accounts, checkIns, feedback, issues, weeklyMetrics } from "./schema";

type Account = typeof accounts.$inferSelect;
type Metrics = typeof weeklyMetrics.$inferSelect;
type CheckIn = typeof checkIns.$inferSelect;
type Feedback = typeof feedback.$inferSelect;

/** Joins one account with its numbers and scores it. Weeks run oldest first, check-ins newest first. */
function toOverview(account: Account, weeks: Metrics[], log: CheckIn[], items: Feedback[], today: string) {
  const facts = {
    latestWeek: weeks.at(-1) ?? null,
    previousWeek: weeks.at(-2) ?? null,
    daysSinceCheckIn: log[0] ? daysBetween(log[0].date, today) : null,
    daysSinceGoLive: daysBetween(account.goLiveDate, today),
    openFeedback: items.filter((f) => isOpenFeedback(f.status)).length,
  };
  return { ...account, ...facts, ...evaluateAccount({ ...account, ...facts }) };
}

export type AccountOverview = ReturnType<typeof toOverview>;

export async function listAccounts(db?: Db, today: string = todayIST()): Promise<AccountOverview[]> {
  const conn = db ?? (await getDb());
  const [accountRows, metricRows, checkInRows, feedbackRows] = await Promise.all([
    conn.select().from(accounts).orderBy(asc(accounts.name)),
    conn.select().from(weeklyMetrics).orderBy(asc(weeklyMetrics.weekStart)),
    conn.select().from(checkIns).orderBy(desc(checkIns.date), desc(checkIns.id)),
    conn.select().from(feedback),
  ]);
  const of = <T extends { accountId: string }>(rows: T[], id: string) => rows.filter((r) => r.accountId === id);
  return accountRows.map((a) =>
    toOverview(a, of(metricRows, a.id), of(checkInRows, a.id), of(feedbackRows, a.id), today),
  );
}

/** Everything the account page shows, or null if there is no such account. */
export async function getAccount(id: string, db?: Db, today: string = todayIST()) {
  const conn = db ?? (await getDb());
  const [[account], weeks, log, items, issueRows] = await Promise.all([
    conn.select().from(accounts).where(eq(accounts.id, id)),
    conn.select().from(weeklyMetrics).where(eq(weeklyMetrics.accountId, id)).orderBy(asc(weeklyMetrics.weekStart)),
    conn.select().from(checkIns).where(eq(checkIns.accountId, id)).orderBy(desc(checkIns.date), desc(checkIns.id)),
    conn.select().from(feedback).where(eq(feedback.accountId, id)).orderBy(desc(feedback.createdAt), desc(feedback.id)),
    conn.select().from(issues).where(eq(issues.accountId, id)).orderBy(desc(issues.createdAt), desc(issues.id)),
  ]);
  if (!account) return null;
  return {
    overview: toOverview(account, weeks, log, items, today),
    weeks,
    checkIns: log,
    feedback: items,
    issues: issueRows.map((i) => ({ ...i, ageDays: daysBetween(i.createdAt, today) })),
  };
}

/** Issues joined with their account and its latest numbers. Newest first. */
async function selectIssues(id: number | undefined, db: Db | undefined, today: string) {
  const conn = db ?? (await getDb());
  const rows = await conn
    .select()
    .from(issues)
    .innerJoin(accounts, eq(issues.accountId, accounts.id))
    .where(id === undefined ? undefined : eq(issues.id, id))
    .orderBy(desc(issues.createdAt), desc(issues.id));
  const weeks = await conn.select().from(weeklyMetrics).orderBy(desc(weeklyMetrics.weekStart));
  return rows.map(({ issues: issue, accounts: account }) => ({
    ...issue,
    accountName: account.name,
    useCase: account.useCase,
    owner: account.owner,
    latestWeek: weeks.find((w) => w.accountId === account.id) ?? null,
    ageDays: daysBetween(issue.createdAt, today),
  }));
}

export type IssueWithAccount = Awaited<ReturnType<typeof selectIssues>>[number];

export const listIssues = (db?: Db, today: string = todayIST()) => selectIssues(undefined, db, today);

export const getIssue = async (id: number, db?: Db, today: string = todayIST()) =>
  Number.isSafeInteger(id) ? ((await selectIssues(id, db, today))[0] ?? null) : null;

/** All feedback with the account it came from and that account's calls last week. Newest first. */
export async function listFeedback(db?: Db) {
  const conn = db ?? (await getDb());
  const [rows, weeks] = await Promise.all([
    conn
      .select()
      .from(feedback)
      .innerJoin(accounts, eq(feedback.accountId, accounts.id))
      .orderBy(desc(feedback.createdAt), desc(feedback.id)),
    conn.select().from(weeklyMetrics).orderBy(desc(weeklyMetrics.weekStart)),
  ]);
  return rows.map(({ feedback: item, accounts: account }) => ({
    ...item,
    accountName: account.name,
    useCase: account.useCase,
    weeklyCalls: weeks.find((w) => w.accountId === account.id)?.calls ?? 0,
  }));
}

export type FeedbackWithAccount = Awaited<ReturnType<typeof listFeedback>>[number];
