import type { IssueWithAccount } from "@/db/queries";
import { formatDate } from "./dates";
import { formatNumber } from "./format";

/** Days a new issue can wait before we point out that nobody has picked it up. */
export const UNANSWERED_AFTER_DAYS = 2;

type IssueState = Pick<IssueWithAccount, "status" | "ageDays">;

export const isOpenIssue = (i: Pick<IssueState, "status">) => i.status !== "Confirmed with customer";
export const isUnanswered = (i: IssueState) => i.status === "New" && i.ageDays >= UNANSWERED_AFTER_DAYS;

export function ageText(days: number): string {
  if (days <= 0) return "Raised today";
  return days === 1 ? "Raised 1 day ago" : `Raised ${days} days ago`;
}

/** The note for the engineers. Same fields, same order, every time, so nobody has to hunt. */
export function issueNote(i: IssueWithAccount): string {
  const w = i.latestWeek;
  const fields: [label: string, value: string][] = [
    ["Account", `${i.accountName} (${i.useCase})`],
    ["Severity", i.severity[0].toUpperCase() + i.severity.slice(1)],
    ["Status", i.status],
    ["What the customer saw", i.description],
    ["Started", formatDate(i.startedAt)],
    ["Example call IDs", i.exampleCallIds.join(", ")],
    ["Already checked", i.alreadyChecked],
    [
      "Account last week",
      w ? `${formatNumber(w.calls)} calls, ${w.answeredPct}% answered, ${w.handoffPct}% handed to a person` : "",
    ],
    ["Raised", `${formatDate(i.createdAt)} by ${i.owner}`],
  ];
  return [
    `Issue ${i.id} for engineering (sample data)`,
    ...fields.map(([label, value]) => `${label}: ${value.trim() || "None given"}`),
  ].join("\n");
}
