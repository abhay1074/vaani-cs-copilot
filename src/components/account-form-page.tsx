import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccount } from "@/db/queries";
import { formatDaysAgo } from "@/lib/format";
import { StatusBadge } from "./ui";

/** Loads the account and shows the heading shared by the pages that act on it. */
export async function loadAccountOr404(params: Promise<{ id: string }>) {
  const account = await getAccount((await params).id);
  if (!account) notFound();
  return account.overview;
}

export function AccountFormHeader({
  account,
  title,
}: {
  account: Awaited<ReturnType<typeof loadAccountOr404>>;
  title: string;
}) {
  return (
    <>
      <Link href={`/accounts/${account.id}`} className="text-sm font-medium text-accent underline">
        Back to {account.name}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">{title}</h1>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
        <StatusBadge status={account.status} />
        <span>Last check-in: {formatDaysAgo(account.daysSinceCheckIn).toLowerCase()}</span>
      </p>
    </>
  );
}
