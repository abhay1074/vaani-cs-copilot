import type { FeedbackWithAccount } from "@/db/queries";
import { SEVERITIES, THEMES } from "@/db/schema";
import { formatDate } from "./dates";
import { formatNumber } from "./format";
import { isOpenFeedback } from "./scoring";

export type Theme = (typeof THEMES)[number];

/** Shipped is not the end: someone still has to tell the customer. */
export const needsTelling = (f: Pick<FeedbackWithAccount, "status">) => f.status === "Shipped";

const newestFirst = (a: FeedbackWithAccount, b: FeedbackWithAccount) =>
  b.createdAt.localeCompare(a.createdAt) || b.id - a.id;

/** Groups feedback by theme, most mentioned first. Themes with no feedback are left out. */
export function groupByTheme(items: FeedbackWithAccount[]) {
  return THEMES.flatMap((theme) => {
    const mentions = items.filter((f) => f.theme === theme).sort(newestFirst);
    if (mentions.length === 0) return [];
    const accounts = [...new Map(mentions.map((f) => [f.accountId, f])).values()]
      .map((f) => ({ id: f.accountId, name: f.accountName, useCase: f.useCase, weeklyCalls: f.weeklyCalls }))
      .sort((a, b) => b.weeklyCalls - a.weeklyCalls);
    // The top quote is the most severe one that is still open, and the newest of those.
    const open = mentions.filter((f) => isOpenFeedback(f.status));
    const top = [...(open.length ? open : mentions)].sort(
      (a, b) => SEVERITIES.indexOf(b.severity) - SEVERITIES.indexOf(a.severity) || newestFirst(a, b),
    )[0];
    return [
      {
        theme,
        mentions,
        accounts,
        openCount: open.length,
        topQuote: top,
        // Each account counts once, however many times it brought this up.
        weeklyCalls: accounts.reduce((sum, a) => sum + a.weeklyCalls, 0),
      },
    ];
  }).sort((a, b) => b.mentions.length - a.mentions.length || b.weeklyCalls - a.weeklyCalls);
}

export type ThemeGroup = ReturnType<typeof groupByTheme>[number];

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** A markdown note for the product team about one theme. */
export function productNote(g: ThemeGroup, today: string): string {
  return [
    `# Customer feedback: ${g.theme}`,
    "",
    `Sample data, made up for a demo. Written ${formatDate(today)}.`,
    "",
    `- Accounts affected: ${g.accounts.length}`,
    `- Mentions: ${g.mentions.length} (${g.openCount} still open)`,
    `- Call volume at stake: ${formatNumber(g.weeklyCalls)} calls last week across these accounts`,
    "",
    "## Accounts",
    "",
    ...g.accounts.map((a) => `- ${a.name} (${a.useCase}): ${formatNumber(a.weeklyCalls)} calls last week`),
    "",
    "## What they said",
    "",
    ...g.mentions.flatMap((f) => [
      `> "${oneLine(f.quote)}"`,
      ">",
      `> ${oneLine(f.saidBy)}, ${f.accountName}, ${formatDate(f.createdAt)}. Severity: ${f.severity}. Status: ${f.status}.`,
      "",
    ]),
  ]
    .join("\n")
    .trimEnd()
    .concat("\n");
}

/** For example "Accent / dialect" becomes "feedback-accent-dialect.md". */
export const noteFileName = (theme: Theme) =>
  `feedback-${theme.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
