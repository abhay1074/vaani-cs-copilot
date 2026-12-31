import Link from "next/link";
import type { issues } from "@/db/schema";
import { ageText, isOpenIssue, isUnanswered } from "@/lib/issue-note";
import { Tag } from "./ui";

type Issue = typeof issues.$inferSelect & { ageDays: number };

export function IssueCard({ issue: i, accountName }: { issue: Issue; accountName?: string }) {
  return (
    <div className="relative rounded-lg border border-line bg-white p-4 focus-within:border-accent hover:border-accent sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Tag>{i.status}</Tag>
        <Tag>{i.severity} severity</Tag>
        <span>{ageText(i.ageDays)}</span>
        {isUnanswered(i) && <span className="font-medium text-red-800">Nobody has picked this up</span>}
      </div>
      <h3 className="mt-2">
        <Link href={`/issues/${i.id}`} className="after:absolute after:inset-0 after:rounded-lg">
          {accountName && <span className="font-semibold">{accountName}: </span>}
          {i.description}
        </Link>
      </h3>
      {i.notes && (
        <p className="mt-2 text-sm text-muted">
          {isOpenIssue(i) ? "Latest" : "Outcome"}: {i.notes}
        </p>
      )}
    </div>
  );
}
