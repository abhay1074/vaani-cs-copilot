import { describe, expect, it } from "vitest";
import { buildSeed } from "@/db/seed-data";
import { FEEDBACK_STATUSES } from "@/db/schema";
import { daysBetween } from "@/lib/dates";
import {
  DEFAULT_THRESHOLDS,
  evaluateAccount,
  growthRules,
  healthRules,
  isOpenFeedback,
  scoreFrom,
  statusFor,
  volumeChangePct,
  type AccountFacts,
  type Week,
} from "@/lib/scoring";

const t = DEFAULT_THRESHOLDS;
const week = (w: Partial<Week> = {}): Week => ({ calls: 1000, answeredPct: 70, handoffPct: 10, avgCallSeconds: 90, ...w });

/** An account that triggers no rule at all. Each test changes one thing. */
const facts = (f: Partial<AccountFacts> = {}): AccountFacts => ({
  useCase: "Inbound sales",
  callDirection: "inbound",
  languages: ["Hindi", "English"],
  repeatCallers: false,
  latestWeek: week(),
  previousWeek: week(),
  daysSinceCheckIn: 1,
  daysSinceGoLive: 100,
  openFeedback: 0,
  ...f,
});
const latest = (w: Partial<Week>) => facts({ latestWeek: week(w) });

describe("the baseline account", () => {
  it("scores 100 with no flags and no ideas", () => {
    expect(evaluateAccount(facts())).toEqual({ score: 100, status: "Healthy", flags: [], ideas: [] });
  });
});

describe("health rules at, just below and just above the threshold", () => {
  it.each([[24.9, false], [25, false], [25.1, true]])("handoffVeryHigh: %s%% -> %s", (pct, fires) => {
    expect(healthRules.handoffVeryHigh(latest({ handoffPct: pct }), t)?.points).toBe(fires ? 20 : undefined);
  });

  it.each([[14.9, false], [15, false], [15.1, true], [25, true], [25.1, false]])("handoffHigh: %s%% -> %s", (pct, fires) => {
    expect(healthRules.handoffHigh(latest({ handoffPct: pct }), t)?.points).toBe(fires ? 10 : undefined);
  });

  it.each([[65.1, false], [65, false], [64.9, true]])("answerRateDropped: 70%% to %s%% -> %s", (pct, fires) => {
    expect(healthRules.answerRateDropped(latest({ answeredPct: pct }), t)?.points).toBe(fires ? 15 : undefined);
  });

  it.each([[901, false], [900, false], [899, true]])("callVolumeDown: 1000 to %s calls -> %s", (calls, fires) => {
    expect(healthRules.callVolumeDown(latest({ calls }), t)?.points).toBe(fires ? 15 : undefined);
  });

  it.each([[6, false], [7, false], [8, true]])("noCheckIn: %s days -> %s", (days, fires) => {
    expect(healthRules.noCheckIn(facts({ daysSinceCheckIn: days }), t)?.points).toBe(fires ? 10 : undefined);
  });

  it.each([[6, false], [7, false], [8, true]])("noCheckIn: never, live for %s days -> %s", (days, fires) => {
    const a = facts({ daysSinceCheckIn: null, daysSinceGoLive: days });
    expect(healthRules.noCheckIn(a, t)?.points).toBe(fires ? 10 : undefined);
  });

  it.each([[1, false], [2, false], [3, true]])("tooMuchOpenFeedback: %s items -> %s", (openFeedback, fires) => {
    expect(healthRules.tooMuchOpenFeedback(facts({ openFeedback }), t)?.points).toBe(fires ? 10 : undefined);
  });
});

describe("growth rules at, just below and just above the threshold", () => {
  it.each([[1199, false], [1200, false], [1201, true]])("volumeGrowing: 1000 to %s calls -> %s", (calls, fires) => {
    expect(growthRules.volumeGrowing(latest({ calls }), t) !== null).toBe(fires);
  });

  it.each([["outbound", true], ["inbound", false], ["both", false]] as const)("outboundOnly: %s -> %s", (callDirection, fires) => {
    expect(growthRules.outboundOnly(facts({ callDirection })) !== null).toBe(fires);
  });

  it.each([[59.9, true], [60, false], [60.1, false]])("oneLanguageLowAnswerRate: %s%% -> %s", (answeredPct, fires) => {
    const a = facts({ languages: ["Hindi"], latestWeek: week({ answeredPct }) });
    expect(growthRules.oneLanguageLowAnswerRate(a, t) !== null).toBe(fires);
  });

  it("oneLanguageLowAnswerRate: stays quiet with two languages", () => {
    expect(growthRules.oneLanguageLowAnswerRate(latest({ answeredPct: 40 }), t)).toBeNull();
  });

  it.each([[true, true], [false, false]])("repeatCallers: %s -> %s", (repeatCallers, fires) => {
    expect(growthRules.repeatCallers(facts({ repeatCallers })) !== null).toBe(fires);
  });

  it.each([[119, false], [120, false], [121, true]])("longSalesCalls: %s seconds -> %s", (avgCallSeconds, fires) => {
    const a = latest({ avgCallSeconds });
    expect(growthRules.longSalesCalls(a, t) !== null).toBe(fires);
    expect(growthRules.longSalesCalls({ ...a, useCase: "Outbound sales" }, t) !== null).toBe(fires);
  });

  it("longSalesCalls: stays quiet for use cases that are not sales", () => {
    expect(growthRules.longSalesCalls({ ...latest({ avgCallSeconds: 300 }), useCase: "Candidate screening" }, t)).toBeNull();
  });
});

describe("editable thresholds", () => {
  // Each case is quiet by default and fires once its own threshold is moved.
  it.each([
    ["handoffHighPct", 9, "handoffHigh"],
    ["handoffVeryHighPct", 9, "handoffVeryHigh"],
    ["answerRateDropPoints", -1, "answerRateDropped"],
    ["volumeDropPct", -1, "callVolumeDown"],
    ["daysWithoutCheckIn", 0, "noCheckIn"],
    ["openFeedbackItems", -1, "tooMuchOpenFeedback"],
    ["volumeGrowthPct", -1, "volumeGrowing"],
    ["longSalesCallSeconds", 89, "longSalesCalls"],
  ] as const)("%s set to %s makes %s fire", (key, value, id) => {
    const { flags, ideas } = evaluateAccount(facts(), { ...t, [key]: value });
    expect([...flags, ...ideas].map((f) => f.id)).toEqual([id]);
  });

  it("lowAnswerRatePct set to 71 makes oneLanguageLowAnswerRate fire", () => {
    const { ideas } = evaluateAccount(facts({ languages: ["Hindi"] }), { ...t, lowAnswerRatePct: 71 });
    expect(ideas.map((i) => i.id)).toEqual(["oneLanguageLowAnswerRate"]);
  });

  it("shows the current threshold in the rule text", () => {
    expect(healthRules.handoffHigh(latest({ handoffPct: 22 }), { ...t, handoffHighPct: 21 })?.rule).toBe("Handoff rate above 21%");
  });
});

describe("score and status", () => {
  it.each([[100, "Healthy"], [80, "Healthy"], [79, "Watch"], [60, "Watch"], [59, "At risk"], [0, "At risk"]])("%s -> %s", (score, status) => {
    expect(statusFor(score)).toBe(status);
  });

  it("uses edited status cut-offs", () => {
    expect(statusFor(85, { ...t, healthyMinScore: 90 })).toBe("Watch");
    expect(statusFor(65, { ...t, watchMinScore: 70 })).toBe("At risk");
  });

  it("never goes below 0", () => {
    expect(scoreFrom([{ points: 60 }, { points: 40 }])).toBe(0);
    expect(scoreFrom([{ points: 60 }, { points: 50 }])).toBe(0);
  });

  it("adds up every flag, counts handoffs once, and puts the most serious first", () => {
    const result = evaluateAccount(
      facts({ latestWeek: week({ calls: 500, answeredPct: 50, handoffPct: 40 }), daysSinceCheckIn: 30, openFeedback: 5 }),
    );
    expect(result.flags.map((f) => f.points)).toEqual([20, 15, 15, 10, 10]);
    expect(result.flags[0].id).toBe("handoffVeryHigh");
    expect(result.score).toBe(30);
  });
});

describe("missing data", () => {
  it("does not flag an account that has no weekly numbers", () => {
    expect(evaluateAccount(facts({ latestWeek: null, previousWeek: null })).score).toBe(100);
  });

  it("skips week-on-week rules in the first week or after a week with no calls", () => {
    expect(volumeChangePct(facts({ previousWeek: null }))).toBeNull();
    expect(volumeChangePct(facts({ previousWeek: week({ calls: 0 }) }))).toBeNull();
    expect(evaluateAccount(facts({ previousWeek: null })).flags).toEqual([]);
  });
});

describe("open feedback", () => {
  it("counts everything until the customer has been told", () => {
    expect(FEEDBACK_STATUSES.filter((s) => !isOpenFeedback(s))).toEqual(["Told the customer"]);
  });
});

describe("the sample accounts tell the intended stories", () => {
  const today = "2026-12-31";
  const seed = buildSeed(today);
  const results = Object.fromEntries(
    seed.accounts.map((a) => {
      const weeks = seed.weeklyMetrics.filter((m) => m.accountId === a.id);
      const lastCheckIn = seed.checkIns.filter((c) => c.accountId === a.id).map((c) => c.date).sort().at(-1);
      return [
        a.id,
        evaluateAccount({
          ...a,
          latestWeek: weeks.at(-1) ?? null,
          previousWeek: weeks.at(-2) ?? null,
          daysSinceCheckIn: lastCheckIn ? daysBetween(lastCheckIn, today) : null,
          daysSinceGoLive: daysBetween(a.goLiveDate, today),
          openFeedback: seed.feedback.filter((f) => f.accountId === a.id && isOpenFeedback(f.status)).length,
        }),
      ];
    }),
  );

  it("gives each account the expected score and status", () => {
    expect(Object.fromEntries(Object.entries(results).map(([id, r]) => [id, `${r.score} ${r.status}`]))).toEqual({
      "sample-admissions": "30 At risk",
      "sample-insurance": "65 Watch",
      "sample-staffing": "70 Watch",
      "sample-lending": "75 Watch",
      "sample-realty": "100 Healthy",
      "sample-motors": "100 Healthy",
      "sample-coaching": "100 Healthy",
      "sample-supplies": "100 Healthy",
    });
  });

  it("triggers every health and growth rule at least once", () => {
    const seen = new Set(Object.values(results).flatMap((r) => [...r.flags, ...r.ideas].map((f) => f.id)));
    expect([...seen].sort()).toEqual([...Object.keys(healthRules), ...Object.keys(growthRules)].sort());
  });
});
