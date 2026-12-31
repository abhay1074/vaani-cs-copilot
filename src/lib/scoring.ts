import type { accounts, feedback, weeklyMetrics } from "@/db/schema";

// Health score and growth ideas. Everything here is a plain function: numbers
// in, result out, no database. To add a rule, add one function to `healthRules`
// or `growthRules` and one test in tests/scoring.test.ts.

export const DEFAULT_THRESHOLDS = {
  // Health rules
  handoffVeryHighPct: 25,
  handoffHighPct: 15,
  answerRateDropPoints: 5,
  volumeDropPct: 10,
  daysWithoutCheckIn: 7,
  openFeedbackItems: 2,
  // Status cut-offs
  healthyMinScore: 80,
  watchMinScore: 60,
  // Growth rules
  volumeGrowthPct: 20,
  lowAnswerRatePct: 60,
  longSalesCallSeconds: 120,
};

export type Thresholds = typeof DEFAULT_THRESHOLDS;

export type Week = Pick<
  typeof weeklyMetrics.$inferSelect,
  "calls" | "answeredPct" | "handoffPct" | "avgCallSeconds"
>;

/** The facts about one account that the rules look at. */
export type AccountFacts = Pick<
  typeof accounts.$inferSelect,
  "useCase" | "callDirection" | "languages" | "repeatCallers"
> & {
  /** The most recent full week, and the one before it. Null if there is no data. */
  latestWeek: Week | null;
  previousWeek: Week | null;
  /** Null if no check-in has ever been logged. */
  daysSinceCheckIn: number | null;
  daysSinceGoLive: number;
  openFeedback: number;
};

/** What a rule returns. `rule` and `reason` are shown so the scoring is never a black box. */
export type HealthFinding = { points: number; rule: string; reason: string; message: string };
export type GrowthFinding = { rule: string; reason: string; message: string };

type HealthRule = (a: AccountFacts, t: Thresholds) => HealthFinding | null;
type GrowthRule = (a: AccountFacts, t: Thresholds) => GrowthFinding | null;

/** Removes floating-point noise, so a change of exactly 10% is not read as 10.000000001%. */
const tidy = (n: number) => Math.round(n * 1e6) / 1e6;
const show = (n: number) => String(Math.round(n * 10) / 10);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Week-on-week change in calls, as a percentage. Null when it cannot be worked out. */
export function volumeChangePct(a: Pick<AccountFacts, "latestWeek" | "previousWeek">): number | null {
  if (!a.latestWeek || !a.previousWeek || a.previousWeek.calls === 0) return null;
  return tidy(((a.latestWeek.calls - a.previousWeek.calls) / a.previousWeek.calls) * 100);
}

/** Feedback stays open until the customer has been told, even after a fix ships. */
export const isOpenFeedback = (status: (typeof feedback.$inferSelect)["status"]) =>
  status !== "Told the customer";

export const healthRules = {
  handoffVeryHigh(a, t) {
    const pct = a.latestWeek?.handoffPct;
    if (pct === undefined || pct <= t.handoffVeryHighPct) return null;
    return {
      points: 20,
      rule: `Handoff rate above ${t.handoffVeryHighPct}%`,
      reason: `${show(pct)}% of calls were handed to a person.`,
      message: "Ask the FDEs to look at the top handoff reasons",
    };
  },

  // Steps aside when handoffVeryHigh applies, so handoffs are only counted once.
  handoffHigh(a, t) {
    const pct = a.latestWeek?.handoffPct;
    if (pct === undefined || pct <= t.handoffHighPct || pct > t.handoffVeryHighPct) return null;
    return {
      points: 10,
      rule: `Handoff rate above ${t.handoffHighPct}%`,
      reason: `${show(pct)}% of calls were handed to a person.`,
      message: "Worth a look at the reasons",
    };
  },

  answerRateDropped(a, t) {
    if (!a.latestWeek || !a.previousWeek) return null;
    const drop = tidy(a.previousWeek.answeredPct - a.latestWeek.answeredPct);
    if (drop <= t.answerRateDropPoints) return null;
    return {
      points: 15,
      rule: `Answer rate down more than ${plural(t.answerRateDropPoints, "point")} week on week`,
      reason: `Answer rate went from ${show(a.previousWeek.answeredPct)}% to ${show(a.latestWeek.answeredPct)}%.`,
      message: "Check calling times and caller ID with the customer",
    };
  },

  callVolumeDown(a, t) {
    const change = volumeChangePct(a);
    if (change === null || -change <= t.volumeDropPct) return null;
    return {
      points: 15,
      rule: `Calls down more than ${t.volumeDropPct}% week on week`,
      reason: `Calls fell ${show(-change)}% in a week.`,
      message: "Find out if they are pulling back",
    };
  },

  // With no check-in on record, the clock starts at go-live.
  noCheckIn(a, t) {
    const days = a.daysSinceCheckIn ?? a.daysSinceGoLive;
    if (days <= t.daysWithoutCheckIn) return null;
    return {
      points: 10,
      rule: `No check-in for more than ${plural(t.daysWithoutCheckIn, "day")}`,
      reason:
        a.daysSinceCheckIn === null
          ? `No check-in logged since they went live ${plural(days, "day")} ago.`
          : `Last check-in was ${plural(days, "day")} ago.`,
      message: "Reach out today, before they have to ask",
    };
  },

  tooMuchOpenFeedback(a, t) {
    if (a.openFeedback <= t.openFeedbackItems) return null;
    return {
      points: 10,
      rule: `More than ${plural(t.openFeedbackItems, "open feedback item")}`,
      reason: `${plural(a.openFeedback, "feedback item")} still open.`,
      message: "Close the loop with them",
    };
  },
} satisfies Record<string, HealthRule>;

export const growthRules = {
  volumeGrowing(a, t) {
    const change = volumeChangePct(a);
    if (change === null || change <= t.volumeGrowthPct) return null;
    return {
      rule: `Calls up more than ${t.volumeGrowthPct}% week on week`,
      reason: `Calls grew ${show(change)}% in a week.`,
      message: "Talk about whether the setup still fits and what they plan next",
    };
  },

  outboundOnly(a) {
    if (a.callDirection !== "outbound") return null;
    return {
      rule: "Outbound calls only",
      reason: "They make calls but have no agent answering when people call back.",
      message: "Suggest an inbound agent so callbacks are answered",
    };
  },

  oneLanguageLowAnswerRate(a, t) {
    const pct = a.latestWeek?.answeredPct;
    if (a.languages.length !== 1 || pct === undefined || pct >= t.lowAnswerRatePct) return null;
    return {
      rule: `One language and answer rate below ${t.lowAnswerRatePct}%`,
      reason: `Only ${a.languages[0]} is set up, and ${show(pct)}% of calls are answered.`,
      message: "Ask whether callers also use Hinglish or another language",
    };
  },

  repeatCallers(a) {
    if (!a.repeatCallers) return null;
    return {
      rule: "Many repeat callers",
      reason: "Many of their callers have called before.",
      message: "Ask if they use call memory",
    };
  },

  longSalesCalls(a, t) {
    const seconds = a.latestWeek?.avgCallSeconds;
    const isSales = a.useCase === "Outbound sales" || a.useCase === "Inbound sales";
    if (!isSales || seconds === undefined || seconds <= t.longSalesCallSeconds) return null;
    return {
      rule: `Sales calls longer than ${t.longSalesCallSeconds} seconds`,
      reason: `The average call lasts ${show(seconds)} seconds.`,
      message: "Review the script, and talk about booking site visits or demos",
    };
  },
} satisfies Record<string, GrowthRule>;

export type HealthRuleId = keyof typeof healthRules;
export type GrowthRuleId = keyof typeof growthRules;
export type Flag = HealthFinding & { id: HealthRuleId };
export type GrowthSuggestion = GrowthFinding & { id: GrowthRuleId };
export type Status = "Healthy" | "Watch" | "At risk";

/** Every account starts at 100, loses points per flag, and never goes below 0. */
export function scoreFrom(flags: Pick<HealthFinding, "points">[]): number {
  return Math.max(0, 100 - flags.reduce((sum, f) => sum + f.points, 0));
}

export function statusFor(score: number, t: Thresholds = DEFAULT_THRESHOLDS): Status {
  if (score >= t.healthyMinScore) return "Healthy";
  return score >= t.watchMinScore ? "Watch" : "At risk";
}

function run<Id extends string, F>(
  rules: Record<Id, (a: AccountFacts, t: Thresholds) => F | null>,
  a: AccountFacts,
  t: Thresholds,
): (F & { id: Id })[] {
  return (Object.keys(rules) as Id[]).flatMap((id) => {
    const finding = rules[id](a, t);
    return finding ? [{ ...finding, id }] : [];
  });
}

/** Runs every rule. Flags come back with the most serious first. */
export function evaluateAccount(a: AccountFacts, t: Thresholds = DEFAULT_THRESHOLDS) {
  const flags: Flag[] = run<HealthRuleId, HealthFinding>(healthRules, a, t).sort((x, y) => y.points - x.points);
  const ideas: GrowthSuggestion[] = run<GrowthRuleId, GrowthFinding>(growthRules, a, t);
  const score = scoreFrom(flags);
  return { score, status: statusFor(score, t), flags, ideas };
}
