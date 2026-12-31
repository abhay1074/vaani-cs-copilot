import type { Metadata } from "next";
import Link from "next/link";
import { primaryButton } from "@/components/button-styles";
import { IssueCard } from "@/components/issue-card";
import { Card, Section } from "@/components/ui";
import { listIssues } from "@/db/queries";
import { isOpenIssue, isUnanswered } from "@/lib/issue-note";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Engineering issues" };

export default async function IssuesPage() {
  const issues = await listIssues();
  // Oldest open issue first, so nothing sits at the bottom of the list.
  const open = issues.filter(isOpenIssue).sort((a, b) => b.ageDays - a.ageDays);
  const closed = issues.filter((i) => !isOpenIssue(i));
  const unanswered = open.filter(isUnanswered).length;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Engineering issues</h1>
          <p className="mt-1 max-w-2xl text-muted">
            What customers have hit, written up for the Forward Deployed Engineers. An issue closes only when the
            customer confirms the fix.
          </p>
        </div>
        <Link href="/issues/new" className={primaryButton}>
          Raise an issue
        </Link>
      </div>

      <Section
        title={`Open (${open.length})`}
        intro={
          unanswered > 0
            ? `${unanswered} ${unanswered === 1 ? "has" : "have"} not been picked up yet. Oldest first.`
            : "Oldest first."
        }
      >
        {open.length === 0 ? (
          <Card>Nothing is waiting on engineering.</Card>
        ) : (
          <ul className="space-y-3">
            {open.map((i) => (
              <li key={i.id}>
                <IssueCard issue={i} accountName={i.accountName} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      {closed.length > 0 && (
        <Section title={`Confirmed with the customer (${closed.length})`}>
          <ul className="space-y-3">
            {closed.map((i) => (
              <li key={i.id}>
                <IssueCard issue={i} accountName={i.accountName} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
