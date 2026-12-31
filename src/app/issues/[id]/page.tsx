import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { IssueStatusForm } from "@/components/issue-forms";
import { Card } from "@/components/ui";
import { getIssue } from "@/db/queries";
import { ageText, isUnanswered, issueNote } from "@/lib/issue-note";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Issue ${(await params).id}` };
}

export default async function IssuePage({ params }: Props) {
  const issue = await getIssue(Number((await params).id));
  if (!issue) notFound();
  const note = issueNote(issue);

  return (
    <>
      <Link href="/issues" className="text-sm font-medium text-accent underline">
        Back to all issues
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">
        Issue {issue.id}:{" "}
        <Link href={`/accounts/${issue.accountId}`} className="underline decoration-line hover:decoration-accent">
          {issue.accountName}
        </Link>
      </h1>
      <p className="mt-1 text-muted">
        {ageText(issue.ageDays)}
        {isUnanswered(issue) && <span className="font-medium text-red-800">. Nobody has picked this up</span>}
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <Card>
          <h2 className="text-lg font-semibold">Note for the engineers</h2>
          <pre className="my-4 whitespace-pre-wrap break-words rounded-md border border-line bg-page p-4 font-sans text-sm leading-relaxed">
            {note}
          </pre>
          <CopyButton text={note} label="Copy note" />
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Where it stands</h2>
          <IssueStatusForm id={issue.id} status={issue.status} notes={issue.notes} />
        </Card>
      </div>
    </>
  );
}
