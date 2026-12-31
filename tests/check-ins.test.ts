import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db";
import { addCheckIn, addIssue, updateIssue } from "@/db/mutations";
import { getAccount, getIssue, listAccounts, listIssues, type AccountOverview } from "@/db/queries";
import { draftLogEntry, draftMessage, MESSAGE_CHANNELS, TONES, type MessageChannel, type Tone } from "@/lib/check-in-message";
import { pickPriorities } from "@/lib/dashboard";
import { addDays, todayIST } from "@/lib/dates";
import { isUnanswered, issueNote } from "@/lib/issue-note";
import { parseCheckIn, parseIssue, parseIssueUpdate } from "@/lib/validation";

const today = todayIST();
let db: Db;
let all: AccountOverview[];
beforeEach(async () => {
  const dir = mkdtempSync(join(tmpdir(), "vaani-"));
  db = await openDb(`file:${join(dir, "test.db").replaceAll("\\", "/")}`);
  all = await listAccounts(db);
});
const account = (id: string) => all.find((a) => a.id === `sample-${id}`)!;
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe("check-in message", () => {
  const channels = Object.keys(MESSAGE_CHANNELS) as MessageChannel[];
  const tones = Object.keys(TONES) as Tone[];

  it("always has the week's numbers and exactly one question about the account", () => {
    for (const a of all)
      for (const channel of channels)
        for (const tone of tones) {
          const text = draftMessage(a, channel, tone);
          expect(text).toContain(a.latestWeek!.calls.toLocaleString("en-IN"));
          expect(text).toContain(`${a.latestWeek!.answeredPct}%`);
          // A call script also opens with "Is now a good time?"
          expect(text.split("?").length - 1).toBe(channel === "call" ? 2 : 1);
          expect(text).not.toMatch(/undefined|null|NaN|FDE|score|flag/i);
        }
  });

  it("raises the most serious flag first", () => {
    expect(draftMessage(account("admissions"), "WhatsApp", "friendly")).toContain("29% of calls were passed to someone on your team.");
    expect(draftMessage(account("insurance"), "WhatsApp", "friendly")).toContain("from 65% to 58%");
  });

  it("turns to growth when nothing is wrong, and to a simple question when there is neither", () => {
    expect(draftMessage(account("realty"), "email", "formal")).toContain("Calls grew from 4,100 to 5,200");
    expect(draftMessage(account("motors"), "email", "formal")).toContain("The numbers are steady");
  });

  it("covers every rule without gaps", () => {
    const base = account("admissions");
    for (const a of all)
      for (const point of [...a.flags, ...a.ideas]) {
        const only = { ...a, flags: [{ ...base.flags[0], id: point.id }] } as AccountOverview;
        expect(draftMessage(only, "WhatsApp", "short")).not.toMatch(/undefined|null|NaN/);
      }
  });

  it("changes with tone and channel", () => {
    const a = account("admissions");
    const texts = channels.flatMap((c) => tones.map((t) => draftMessage(a, c, t)));
    expect(new Set(texts).size).toBe(9);
    expect(draftMessage(a, "email", "formal")).toMatch(/^Subject: .+\n\nDear Sample Admissions Co team,/);
    expect(draftMessage(a, "email", "formal")).toMatch(/Regards,\nAbhay$/);
    expect(draftMessage(a, "WhatsApp", "short").length).toBeLessThan(draftMessage(a, "WhatsApp", "friendly").length);
  });

  it("suggests a log entry that passes validation", () => {
    for (const a of all)
      for (const channel of channels) {
        const entry = draftLogEntry(a, channel);
        expect(parseCheckIn(form({ accountId: a.id, date: today, channel, ...entry }), today).ok).toBe(true);
      }
  });
});

describe("marking a message as sent", () => {
  it("resets days since check-in, clears that flag and drops the account from today's priorities", async () => {
    expect(account("admissions")).toMatchObject({ daysSinceCheckIn: 12, score: 30 });
    const saved = await addCheckIn(db, {
      accountId: "sample-admissions", date: today, channel: "WhatsApp", summary: "Sent numbers", nextStep: "Wait for reply",
    });
    expect(saved).toBe(true);
    const after = await getAccount("sample-admissions", db);
    expect(after?.overview).toMatchObject({ daysSinceCheckIn: 0, score: 40 });
    expect(after?.checkIns[0]).toMatchObject({ summary: "Sent numbers", channel: "WhatsApp", owner: "Abhay" });
    expect(pickPriorities(await listAccounts(db)).map((a) => a.id)).not.toContain("sample-admissions");
  });

  it("keeps the newest date when an older check-in is logged later", async () => {
    await addCheckIn(db, { accountId: "sample-motors", date: addDays(today, -20), channel: "call", summary: "x", nextStep: "y" });
    expect((await getAccount("sample-motors", db))?.overview.daysSinceCheckIn).toBe(2);
  });

  it("refuses an unknown account", async () => {
    expect(await addCheckIn(db, { accountId: "nope", date: today, channel: "call", summary: "x", nextStep: "y" })).toBe(false);
  });
});

describe("form checks", () => {
  const checkIn = { accountId: "sample-motors", date: today, channel: "call", summary: "Talked", nextStep: "Call again" };
  const issue = {
    accountId: "sample-motors", severity: "high", description: "Wrong name", startedAt: today,
    exampleCallIds: "DEMO-1, DEMO-2\nDEMO-1", alreadyChecked: "One call",
  };

  it.each([
    [{ summary: "  " }, "summary"],
    [{ nextStep: "" }, "nextStep"],
    [{ channel: "fax" }, "channel"],
    [{ date: addDays(todayIST(), 1) }, "date"],
    [{ date: "2026-02-30" }, "date"],
    [{ date: "yesterday" }, "date"],
    [{ summary: "x".repeat(1001) }, "summary"],
  ])("rejects a check-in with %o", (change, field) => {
    const result = parseCheckIn(form({ ...checkIn, ...change }), today);
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual([field]);
  });

  it("accepts text of exactly the maximum length", () => {
    expect(parseCheckIn(form({ ...checkIn, summary: "x".repeat(1000) }), today).ok).toBe(true);
  });

  it("splits call IDs and removes repeats", () => {
    const result = parseIssue(form(issue), today);
    expect(result.ok && result.value.exampleCallIds).toEqual(["DEMO-1", "DEMO-2"]);
  });

  it("allows no call IDs, but not eleven", () => {
    expect(parseIssue(form({ ...issue, exampleCallIds: "" }), today).ok).toBe(true);
    const eleven = Array.from({ length: 11 }, (_, i) => `D-${i}`).join(",");
    expect(parseIssue(form({ ...issue, exampleCallIds: eleven }), today).ok).toBe(false);
  });

  it("rejects an unknown issue status", () => {
    expect(parseIssueUpdate(form({ id: "1", status: "Done", notes: "" })).ok).toBe(false);
  });
});

describe("engineering issues", () => {
  const labels = (note: string) => note.split("\n").slice(1).map((line) => line.split(":")[0]);
  const ORDER = [
    "Account", "Severity", "Status", "What the customer saw", "Started",
    "Example call IDs", "Already checked", "Account last week", "Raised",
  ];

  it("writes every note with the same fields in the same order", async () => {
    const rows = await listIssues(db);
    expect(rows).toHaveLength(4);
    for (const i of rows) expect(labels(issueNote(i))).toEqual(ORDER);
  });

  it("keeps the field and says so when something is missing", async () => {
    const [first] = await listIssues(db);
    const note = issueNote({ ...first, exampleCallIds: [], latestWeek: null });
    expect(labels(note)).toEqual(ORDER);
    expect(note).toContain("Example call IDs: None given");
    expect(note).toContain("Account last week: None given");
  });

  it("creates an issue as New, raised today, then tracks its status", async () => {
    const id = await addIssue(db, {
      accountId: "sample-realty", severity: "medium", description: "Bookings missing", startedAt: addDays(today, -1),
      exampleCallIds: ["DEMO-9"], alreadyChecked: "Two calls",
    }, today);
    expect(await getIssue(id!, db)).toMatchObject({ status: "New", ageDays: 0, notes: "", accountName: "Sample Realty Group" });
    expect(await updateIssue(db, { id: id!, status: "With FDE", notes: "On it" })).toBe(true);
    expect(await getIssue(id!, db)).toMatchObject({ status: "With FDE", notes: "On it" });
  });

  it("refuses an unknown account or issue", async () => {
    const input = { severity: "low" as const, description: "x", startedAt: today, exampleCallIds: [], alreadyChecked: "x" };
    expect(await addIssue(db, { ...input, accountId: "nope" }, today)).toBeNull();
    expect(await updateIssue(db, { id: 999, status: "Fixed", notes: "" })).toBe(false);
    expect(await getIssue(999, db)).toBeNull();
    expect(await getIssue(NaN, db)).toBeNull();
  });

  it("points out new issues nobody has picked up after 2 days", () => {
    expect(isUnanswered({ status: "New", ageDays: 1 })).toBe(false);
    expect(isUnanswered({ status: "New", ageDays: 2 })).toBe(true);
    expect(isUnanswered({ status: "With FDE", ageDays: 9 })).toBe(false);
  });
});
