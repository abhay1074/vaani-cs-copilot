import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db";
import { addFeedback, updateFeedbackStatus } from "@/db/mutations";
import { getAccount, listFeedback, type FeedbackWithAccount } from "@/db/queries";
import { THEMES } from "@/db/schema";
import { todayIST } from "@/lib/dates";
import { groupByTheme, needsTelling, noteFileName, productNote } from "@/lib/feedback-board";
import { parseFeedback, parseFeedbackStatus } from "@/lib/validation";

let db: Db;
let items: FeedbackWithAccount[];
beforeEach(async () => {
  const dir = mkdtempSync(join(tmpdir(), "vaani-"));
  db = await openDb(`file:${join(dir, "test.db").replaceAll("\\", "/")}`);
  items = await listFeedback(db);
});
const group = (theme: string, from = items) => groupByTheme(from).find((g) => g.theme === theme)!;

describe("grouping by theme", () => {
  it("keeps every item exactly once and shows the most mentioned theme first", () => {
    const groups = groupByTheme(items);
    expect(groups.flatMap((g) => g.mentions).length).toBe(15);
    expect(groups.map((g) => g.theme).sort()).toEqual([...THEMES].sort());
    expect(groups[0]).toMatchObject({ theme: "Reporting", openCount: 3 });
  });

  it("lists the newest mention first", () => {
    const dates = group("Reporting").mentions.map((f) => f.createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("picks the most severe open quote as the top one", () => {
    expect(group("Latency").topQuote).toMatchObject({ accountId: "sample-admissions", severity: "high" });
    const told = items.map((f) =>
      f.theme === "Latency" && f.accountId === "sample-admissions" ? { ...f, status: "Told the customer" as const } : f,
    );
    expect(group("Latency", told).topQuote.accountId).toBe("sample-staffing");
  });

  it("counts an account and its calls once, however often it brings a theme up", async () => {
    // Admissions 3440 + Staffing 1570
    expect(group("Latency")).toMatchObject({ weeklyCalls: 5010 });
    await addFeedback(db, { accountId: "sample-admissions", quote: "Again", saidBy: "Counsellor", theme: "Latency", severity: "low" }, todayIST());
    const after = group("Latency", await listFeedback(db));
    expect(after).toMatchObject({ weeklyCalls: 5010 });
    expect(after.mentions).toHaveLength(3);
    expect(after.accounts).toHaveLength(2);
  });

  it("copes with no feedback", () => {
    expect(groupByTheme([])).toEqual([]);
  });
});

describe("closing the loop", () => {
  it("treats shipped feedback as not finished until the customer is told", async () => {
    const shipped = items.filter(needsTelling);
    expect(shipped.map((f) => f.accountId)).toEqual(["sample-lending"]);
    expect((await getAccount("sample-lending", db))?.overview.openFeedback).toBe(2);
    expect(await updateFeedbackStatus(db, { id: shipped[0].id, status: "Told the customer" })).toBe(true);
    expect((await getAccount("sample-lending", db))?.overview.openFeedback).toBe(1);
  });

  it("raises the health score once feedback drops back to the threshold", async () => {
    expect((await getAccount("sample-admissions", db))?.overview.score).toBe(30);
    const one = items.find((f) => f.accountId === "sample-admissions")!;
    await updateFeedbackStatus(db, { id: one.id, status: "Told the customer" });
    expect((await getAccount("sample-admissions", db))?.overview.score).toBe(40);
  });

  it("refuses an unknown item or account", async () => {
    expect(await updateFeedbackStatus(db, { id: 999, status: "New" })).toBe(false);
    expect(await addFeedback(db, { accountId: "nope", quote: "x", saidBy: "y", theme: "Other", severity: "low" }, todayIST())).toBe(false);
  });
});

describe("product note", () => {
  it("lists the accounts, the quotes and the call volume at stake", () => {
    const note = productNote(group("Latency"), "2026-12-31");
    expect(note).toMatch(/^# Customer feedback: Latency\n/);
    expect(note).toContain("Sample data, made up for a demo.");
    expect(note).toContain("- Accounts affected: 2\n- Mentions: 2 (2 still open)");
    expect(note).toContain("- Call volume at stake: 5,010 calls last week across these accounts");
    expect(note).toContain("- Sample Admissions Co (Education admissions): 3,440 calls last week");
    for (const f of group("Latency").mentions) expect(note).toContain(`> "${f.quote}"`);
  });

  it("keeps a quote with line breaks inside its quote block", () => {
    const g = group("Latency");
    const note = productNote({ ...g, mentions: [{ ...g.mentions[0], quote: "Line one\n\n# Line two" }] }, "2026-12-31");
    expect(note).toContain('> "Line one # Line two"');
  });

  it("makes a safe file name for every theme", () => {
    for (const theme of THEMES) expect(noteFileName(theme)).toMatch(/^feedback-[a-z-]+\.md$/);
    expect(noteFileName("Accent / dialect")).toBe("feedback-accent-dialect.md");
  });
});

describe("feedback form", () => {
  const good = { accountId: "sample-motors", quote: "Nice", saidBy: "Manager", theme: "Pricing", severity: "low" };
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [k, v] of Object.entries(fields)) data.set(k, v);
    return data;
  };

  it("accepts a complete form", () => {
    expect(parseFeedback(form(good))).toEqual({ ok: true, value: good });
  });

  it.each([[{ quote: " " }, "quote"], [{ quote: "x".repeat(301) }, "quote"], [{ saidBy: "" }, "saidBy"], [{ theme: "" }, "theme"], [{ severity: "huge" }, "severity"], [{ accountId: "" }, "accountId"]])(
    "rejects %o",
    (change, field) => {
      const result = parseFeedback(form({ ...good, ...change }));
      expect(result.ok ? [] : Object.keys(result.errors)).toEqual([field]);
    },
  );

  it("rejects an unknown status", () => {
    expect(parseFeedbackStatus(form({ id: "1", status: "Ignored" })).ok).toBe(false);
  });
});
