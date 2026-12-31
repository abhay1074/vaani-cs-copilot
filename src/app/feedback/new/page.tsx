import type { Metadata } from "next";
import Link from "next/link";
import { NewFeedbackForm } from "@/components/new-feedback-form";
import { Card } from "@/components/ui";
import { listAccounts } from "@/db/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add feedback" };

type Props = { searchParams: Promise<{ account?: string | string[] }> };

export default async function NewFeedbackPage({ searchParams }: Props) {
  const accounts = (await listAccounts()).map(({ id, name }) => ({ id, name }));
  const { account } = await searchParams;
  const chosen = accounts.find((a) => a.id === account);
  return (
    <>
      <Link href={chosen ? `/accounts/${chosen.id}` : "/feedback"} className="text-sm font-medium text-accent underline">
        Back to {chosen?.name ?? "the feedback board"}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">Add feedback</h1>
      <Card className="mt-6 max-w-2xl">
        <NewFeedbackForm accounts={accounts} accountId={chosen?.id ?? ""} />
      </Card>
    </>
  );
}
