import type { Metadata } from "next";
import Link from "next/link";
import { NewIssueForm } from "@/components/issue-forms";
import { Card } from "@/components/ui";
import { listAccounts } from "@/db/queries";
import { todayIST } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Raise an issue" };

type Props = { searchParams: Promise<{ account?: string | string[] }> };

export default async function NewIssuePage({ searchParams }: Props) {
  const accounts = (await listAccounts()).map(({ id, name }) => ({ id, name }));
  const { account } = await searchParams;
  const chosen = accounts.find((a) => a.id === account);
  return (
    <>
      <Link href={chosen ? `/accounts/${chosen.id}` : "/issues"} className="text-sm font-medium text-accent underline">
        Back to {chosen?.name ?? "all issues"}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">Raise an issue for engineering</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Fill this in once and get a clean note to paste into Slack or a ticket. Last week&apos;s numbers for the
        account are added for you.
      </p>
      <Card className="mt-6 max-w-2xl">
        <NewIssueForm accounts={accounts} accountId={chosen?.id ?? ""} today={todayIST()} />
      </Card>
    </>
  );
}
