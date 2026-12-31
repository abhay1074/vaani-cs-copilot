import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { primaryButton, secondaryButton } from "@/components/button-styles";
import { IssueCard } from "@/components/issue-card";
import { TrendCharts } from "@/components/trend-charts";
import { Card, Fact, Section, StatusBadge, Tag } from "@/components/ui";
import { getAccount } from "@/db/queries";
import { formatDate } from "@/lib/dates";
import { formatDaysAgo } from "@/lib/format";
import { isOpenIssue } from "@/lib/issue-note";
import { isOpenFeedback } from "@/lib/scoring";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string | string[] }>;
};

// Shared by the page and its title, so the database is read once per visit.
const load = cache((id: string) => getAccount(id));

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const account = await load((await params).id);
  return { title: account?.overview.name ?? "Account not found" };
}

export default async function AccountPage({ params, searchParams }: Props) {
  const account = await load((await params).id);
  if (!account) notFound();
  const { overview: a, weeks, checkIns, feedback, issues } = account;
  const openIssues = issues.filter(isOpenIssue);
  const closedIssues = issues.length - openIssues.length;

  const justSaved = (await searchParams).saved === "check-in" && a.daysSinceCheckIn !== null;

  return (
    <>
      {justSaved && (
        <p role="status" className="mb-6 rounded-lg border border-green-300 bg-green-50 p-4 text-green-900">
          Check-in saved. Last check-in is now: {formatDaysAgo(a.daysSinceCheckIn).toLowerCase()}.
        </p>
      )}
      <Link href="/" className="text-sm font-medium text-accent underline">
        Back to all accounts
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold">{a.name}</h1>
        <StatusBadge status={a.status} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
        <Fact label="Health score" value={`${a.score} of 100`} />
        <Fact label="Use case" value={a.useCase} />
        <Fact label="Languages" value={a.languages.join(", ")} />
        <Fact label="Live since" value={formatDate(a.goLiveDate)} />
        <Fact label="Owner" value={a.owner} />
        <Fact label="Last check-in" value={formatDaysAgo(a.daysSinceCheckIn)} />
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={`/accounts/${a.id}/check-in`} className={primaryButton}>
          Draft check-in message
        </Link>
        <Link href={`/accounts/${a.id}/log`} className={secondaryButton}>
          Log a check-in
        </Link>
        <Link href={`/issues/new?account=${a.id}`} className={secondaryButton}>
          Raise an issue for engineering
        </Link>
        <Link href={`/feedback/new?account=${a.id}`} className={secondaryButton}>
          Add feedback
        </Link>
      </div>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Check in before they ask" intro="What looks wrong, and the rule that spotted it.">
          {a.flags.length === 0 ? (
            <Card>Nothing is flagged. A quick friendly check-in is enough this week.</Card>
          ) : (
            <>
              <ul className="space-y-3">
                {a.flags.map((f) => (
                  <li key={f.id}>
                    <Card>
                      <h3 className="font-semibold">{f.message}</h3>
                      <p className="mt-1">{f.reason}</p>
                      <p className="mt-2 text-sm text-muted">
                        Rule: {f.rule}. Takes off {f.points} points.
                      </p>
                    </Card>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted">
                Score: 100{a.flags.map((f) => ` − ${f.points}`).join("")} = {a.score}
              </p>
            </>
          )}
        </Section>

        <Section title="Growth ideas" intro="Ways to do more for them, and why each one came up.">
          {a.ideas.length === 0 ? (
            <Card>No ideas from the rules this week.</Card>
          ) : (
            <ul className="space-y-3">
              {a.ideas.map((idea) => (
                <li key={idea.id}>
                  <Card>
                    <h3 className="font-semibold">{idea.message}</h3>
                    <p className="mt-1">{idea.reason}</p>
                    <p className="mt-2 text-sm text-muted">Rule: {idea.rule}.</p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title={`Last ${weeks.length} weeks`}>
        <TrendCharts weeks={weeks} />
      </Section>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Check-in log">
          {checkIns.length === 0 ? (
            <Card>No check-ins logged yet for this account.</Card>
          ) : (
            <ol className="space-y-3">
              {checkIns.map((c) => (
                <li key={c.id}>
                  <Card>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                      <time dateTime={c.date}>{formatDate(c.date)}</time>
                      <Tag>{c.channel}</Tag>
                      <span>{c.owner}</span>
                    </div>
                    <p className="mt-2">{c.summary}</p>
                    <p className="mt-2 text-sm">
                      <span className="font-semibold">Next step:</span> {c.nextStep}
                    </p>
                  </Card>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section title="Open issues">
          {openIssues.length === 0 ? (
            <Card>Nothing is waiting on engineering.</Card>
          ) : (
            <ul className="space-y-3">
              {openIssues.map((i) => (
                <li key={i.id}>
                  <IssueCard issue={i} />
                </li>
              ))}
            </ul>
          )}
          {closedIssues > 0 && (
            <p className="mt-3 text-sm text-muted">
              {closedIssues === 1 ? "1 earlier issue was" : `${closedIssues} earlier issues were`} fixed and confirmed
              with the customer.
            </p>
          )}
        </Section>
      </div>

      <Section title="Feedback from this account">
        {feedback.length === 0 ? (
          <Card>No feedback recorded yet.</Card>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {feedback.map((f) => (
              <li key={f.id}>
                <Card className="h-full">
                  <blockquote>&ldquo;{f.quote}&rdquo;</blockquote>
                  <p className="mt-2 text-sm text-muted">
                    {f.saidBy}, {formatDate(f.createdAt)} (sample quote)
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Tag>{f.theme}</Tag>
                    <Tag>{isOpenFeedback(f.status) ? `Open: ${f.status}` : `Closed: ${f.status}`}</Tag>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
