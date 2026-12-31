import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db";
import { getAccount, listAccounts, type AccountOverview } from "@/db/queries";
import { filterAndSort, parseFilters, pickPriorities, weeklyNumbers } from "@/lib/dashboard";

let db: Db;
let all: AccountOverview[];
beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), "vaani-"));
  db = await openDb(`file:${join(dir, "test.db").replaceAll("\\", "/")}`);
  all = await listAccounts(db);
});

const ids = (rows: AccountOverview[]) => rows.map((a) => a.id.replace("sample-", ""));
const none = { sort: "risk", status: null, useCase: null } as const;

describe("sorting and filtering", () => {
  it("puts the riskiest account first by default", () => {
    expect(ids(filterAndSort(all, none)).slice(0, 4)).toEqual(["admissions", "insurance", "staffing", "lending"]);
  });

  it("sorts by name", () => {
    const names = filterAndSort(all, { ...none, sort: "name" }).map((a) => a.name);
    expect(names).toEqual([...names].sort());
  });

  it("sorts by days since check-in, with never-contacted accounts first", () => {
    expect(ids(filterAndSort(all, { ...none, sort: "checkin" }))).toEqual([
      "insurance", "lending", "admissions", "staffing", "coaching", "supplies", "realty", "motors",
    ]);
  });

  it("filters by status, by use case, and by both", () => {
    expect(ids(filterAndSort(all, { ...none, status: "Watch" }))).toEqual(["insurance", "staffing", "lending"]);
    expect(ids(filterAndSort(all, { ...none, useCase: "Education admissions" }))).toEqual(["admissions", "coaching"]);
    expect(ids(filterAndSort(all, { ...none, status: "At risk", useCase: "Inbound sales" }))).toEqual([]);
  });

  it("does not change the list it was given", () => {
    const before = ids(all);
    filterAndSort(all, { ...none, sort: "checkin" });
    expect(ids(all)).toEqual(before);
  });

  it("reads filters from the address and ignores nonsense", () => {
    const useCases = ["Inbound sales"];
    expect(parseFilters(new URLSearchParams("sort=name&status=At+risk&useCase=Inbound+sales"), useCases)).toEqual({
      sort: "name", status: "At risk", useCase: "Inbound sales",
    });
    expect(parseFilters(new URLSearchParams("sort=toString&status=x&useCase=y"), useCases)).toEqual(none);
  });
});

describe("today's priorities", () => {
  it("picks the three riskiest accounts, each with its most serious flag first", () => {
    const top = pickPriorities(all);
    expect(ids(top)).toEqual(["admissions", "insurance", "staffing"]);
    expect(top.map((a) => a.flags[0].id)).toEqual(["handoffVeryHigh", "answerRateDropped", "handoffHigh"]);
  });

  it("drops an account once it has been contacted today", () => {
    const contacted = all.map((a) => (a.id === "sample-admissions" ? { ...a, daysSinceCheckIn: 0 } : a));
    expect(ids(pickPriorities(contacted))).toEqual(["insurance", "staffing", "lending"]);
  });

  it("never lists an account with no flags", () => {
    expect(pickPriorities(all.filter((a) => a.status === "Healthy"))).toEqual([]);
  });
});

describe("weekly numbers", () => {
  it("adds up the latest week", () => {
    // 3440 + 5200 + 2625 + 1570 + 7150 + 2160 + 3150 + 1080
    expect(weeklyNumbers(all)).toEqual({ totalCalls: 26375, answeredPct: 65, atRisk: 1, openFeedback: 13 });
  });

  it("weights the answer rate by calls", () => {
    const [a, b] = all;
    const week = (calls: number, answeredPct: number) => ({ ...a.latestWeek!, calls, answeredPct });
    expect(weeklyNumbers([{ ...a, latestWeek: week(900, 50) }, { ...b, latestWeek: week(100, 100) }]).answeredPct).toBe(55);
  });

  it("copes with no data", () => {
    expect(weeklyNumbers([])).toEqual({ totalCalls: 0, answeredPct: null, atRisk: 0, openFeedback: 0 });
  });
});

describe("account detail", () => {
  it("loads one account's own records, oldest week first and newest log entry first", async () => {
    const detail = await getAccount("sample-admissions", db);
    expect(detail?.overview.score).toBe(30);
    expect(detail?.weeks).toHaveLength(8);
    expect(detail?.weeks.at(-1)?.calls).toBe(3440);
    expect(detail?.feedback.map((f) => f.accountId)).toEqual(Array(3).fill("sample-admissions"));
    expect(detail?.issues.map((i) => i.ageDays)).toEqual([8]);
  });

  it("agrees with the dashboard on every account", async () => {
    for (const a of all) expect((await getAccount(a.id, db))?.overview).toEqual(a);
  });

  it("returns null for an unknown account", async () => {
    expect(await getAccount("nope", db)).toBeNull();
  });
});
