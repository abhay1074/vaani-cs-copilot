import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { openDb, resetDemoData, type Db } from "@/db";
import { listAccounts } from "@/db/queries";
import { THEMES, USE_CASES, accounts, checkIns, feedback, issues, weeklyMetrics } from "@/db/schema";
import { todayIST } from "@/lib/dates";

let db: Db;
beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), "vaani-"));
  db = await openDb(`file:${join(dir, "test.db").replaceAll("\\", "/")}`);
});

describe("seed data", () => {
  it("has the amounts the spec asks for", async () => {
    expect(await db.$count(accounts)).toBe(8);
    expect(await db.$count(weeklyMetrics)).toBe(64);
    expect(await db.$count(feedback)).toBe(15);
    expect(await db.$count(checkIns)).toBe(6);
    expect(await db.$count(issues)).toBe(4);
  });

  it("covers every use case and every feedback theme", async () => {
    const useCases = new Set((await db.select().from(accounts)).map((a) => a.useCase));
    const themes = new Set((await db.select().from(feedback)).map((f) => f.theme));
    expect([...useCases].sort()).toEqual([...USE_CASES].sort());
    expect([...themes].sort()).toEqual([...THEMES].sort());
  });

  it("labels every account name as a sample", async () => {
    for (const a of await db.select().from(accounts)) expect(a.name).toMatch(/^Sample /);
  });

  it("lists accounts with their latest week and days since check-in", async () => {
    const rows = await listAccounts(db);
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(byId["sample-admissions"].latestWeek?.calls).toBe(3440);
    expect(byId["sample-admissions"].daysSinceCheckIn).toBe(12);
    expect(byId["sample-lending"].daysSinceCheckIn).toBeNull();
  });

  it("reset removes visitor changes and restores the original data", async () => {
    await db.insert(checkIns).values({
      accountId: "sample-lending", date: todayIST(), channel: "call", summary: "x", nextStep: "y", owner: "z",
    });
    await db.update(accounts).set({ name: "Changed" }).where(eq(accounts.id, "sample-motors"));
    await resetDemoData(db);
    expect(await db.$count(checkIns)).toBe(6);
    const rows = await listAccounts(db);
    expect(rows.find((r) => r.id === "sample-motors")?.name).toBe("Sample Motors");
  });

  it("reset keeps the same issue numbers, so links to them still work", async () => {
    await resetDemoData(db);
    await resetDemoData(db);
    const ids = (await db.select({ id: issues.id }).from(issues)).map((i) => i.id);
    expect(ids.sort()).toEqual([1, 2, 3, 4]);
  });
});
