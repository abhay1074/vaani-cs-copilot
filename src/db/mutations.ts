import { eq } from "drizzle-orm";
import type { Db } from "./index";
import { accounts, checkIns, feedback, issues } from "./schema";

const accountOwner = async (db: Db, id: string) =>
  (await db.select({ owner: accounts.owner }).from(accounts).where(eq(accounts.id, id)))[0]?.owner;

/** Returns false if the account does not exist. The account's owner is recorded as the author. */
export async function addCheckIn(db: Db, input: Omit<typeof checkIns.$inferInsert, "id" | "owner">) {
  const owner = await accountOwner(db, input.accountId);
  if (!owner) return false;
  await db.insert(checkIns).values({ ...input, owner });
  return true;
}

/** Returns the new issue's number, or null if the account does not exist. */
export async function addIssue(
  db: Db,
  input: Omit<typeof issues.$inferInsert, "id" | "status" | "notes" | "createdAt">,
  today: string,
) {
  if (!(await accountOwner(db, input.accountId))) return null;
  const [row] = await db
    .insert(issues)
    .values({ ...input, status: "New", createdAt: today })
    .returning({ id: issues.id });
  return row.id;
}

/** Returns false if the issue does not exist. */
export async function updateIssue(
  db: Db,
  { id, status, notes }: Pick<typeof issues.$inferSelect, "id" | "status" | "notes">,
) {
  const rows = await db.update(issues).set({ status, notes }).where(eq(issues.id, id)).returning({ id: issues.id });
  return rows.length > 0;
}

/** Returns false if the account does not exist. */
export async function addFeedback(
  db: Db,
  input: Omit<typeof feedback.$inferInsert, "id" | "status" | "createdAt">,
  today: string,
) {
  if (!(await accountOwner(db, input.accountId))) return false;
  await db.insert(feedback).values({ ...input, status: "New", createdAt: today });
  return true;
}

/** Returns false if the feedback does not exist. */
export async function updateFeedbackStatus(
  db: Db,
  { id, status }: Pick<typeof feedback.$inferSelect, "id" | "status">,
) {
  const rows = await db.update(feedback).set({ status }).where(eq(feedback.id, id)).returning({ id: feedback.id });
  return rows.length > 0;
}
