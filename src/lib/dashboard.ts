import type { AccountOverview } from "@/db/queries";
import type { Status } from "@/lib/scoring";

// Sorting, filtering and totals for the dashboard. Plain functions, no database.

export const STATUSES: Status[] = ["At risk", "Watch", "Healthy"];

export const SORTS = {
  risk: "Most at risk first",
  name: "Name, A to Z",
  checkin: "Longest since check-in",
} as const;
export type Sort = keyof typeof SORTS;

/** Days without contact. With no check-in on record, count from go-live, as the rule does. */
const daysQuiet = (a: AccountOverview) => a.daysSinceCheckIn ?? a.daysSinceGoLive;

const byName = (a: AccountOverview, b: AccountOverview) => a.name.localeCompare(b.name, "en");
const comparers: Record<Sort, (a: AccountOverview, b: AccountOverview) => number> = {
  risk: (a, b) => a.score - b.score || daysQuiet(b) - daysQuiet(a) || byName(a, b),
  name: byName,
  checkin: (a, b) => daysQuiet(b) - daysQuiet(a) || byName(a, b),
};

export type Filters = { sort: Sort; status: Status | null; useCase: string | null };

export function filterAndSort(accounts: AccountOverview[], { sort, status, useCase }: Filters) {
  return accounts
    .filter((a) => (!status || a.status === status) && (!useCase || a.useCase === useCase))
    .sort(comparers[sort]);
}

/** Reads filters from the page address, ignoring anything it does not recognise. */
export function parseFilters(params: { get(key: string): string | null }, useCases: string[]): Filters {
  const sort = params.get("sort") ?? "";
  const status = params.get("status");
  const useCase = params.get("useCase");
  return {
    sort: Object.hasOwn(SORTS, sort) ? (sort as Sort) : "risk",
    status: STATUSES.find((s) => s === status) ?? null,
    useCase: useCases.find((u) => u === useCase) ?? null,
  };
}

/** The accounts to contact today: flagged, not already contacted today, riskiest first. */
export function pickPriorities(accounts: AccountOverview[], limit = 3) {
  return accounts
    .filter((a) => a.flags.length > 0 && a.daysSinceCheckIn !== 0)
    .sort(comparers.risk)
    .slice(0, limit);
}

export function weeklyNumbers(accounts: AccountOverview[]) {
  const weeks = accounts.flatMap((a) => (a.latestWeek ? [a.latestWeek] : []));
  const totalCalls = weeks.reduce((sum, w) => sum + w.calls, 0);
  return {
    totalCalls,
    // Weighted by calls, so a tiny account cannot swing the average.
    answeredPct: totalCalls
      ? Math.round(weeks.reduce((sum, w) => sum + w.calls * w.answeredPct, 0) / totalCalls)
      : null,
    atRisk: accounts.filter((a) => a.status === "At risk").length,
    openFeedback: accounts.reduce((sum, a) => sum + a.openFeedback, 0),
  };
}
