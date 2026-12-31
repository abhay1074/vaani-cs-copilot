import Link from "next/link";
import { AccountBoard } from "@/components/account-board";
import { Card, Section, StatusBadge } from "@/components/ui";
import { listAccounts } from "@/db/queries";
import { pickPriorities, weeklyNumbers } from "@/lib/dashboard";
import { formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";

// Read the database on every visit, never at build time.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const accounts = await listAccounts();
  if (accounts.length === 0) {
    return (
      <Card>
        <h1 className="text-xl font-semibold">No accounts to show</h1>
        <p className="mt-2 text-muted">Use &quot;Reset demo data&quot; at the top to bring the samples back.</p>
      </Card>
    );
  }

  const priorities = pickPriorities(accounts);
  const numbers = weeklyNumbers(accounts);
  const week = accounts.find((a) => a.latestWeek)?.latestWeek?.weekStart;

  return (
    <>
      <h1 className="text-2xl font-semibold">Who needs a check-in today?</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Weekly numbers from every live account, scored by simple rules, so customers hear from me before they have to
        ask for help.
      </p>

      <Section title="Today's priorities">
        {priorities.length === 0 ? (
          <Card>Nobody needs a call today. Every flagged account has been contacted.</Card>
        ) : (
          <ol className="grid gap-4 lg:grid-cols-3">
            {priorities.map((a, i) => (
              <li
                key={a.id}
                className="relative rounded-lg border border-line bg-white p-4 focus-within:border-accent hover:border-accent sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">
                    <Link href={`/accounts/${a.id}`} className="after:absolute after:inset-0 after:rounded-lg">
                      {i + 1}. {a.name}
                    </Link>
                  </h3>
                  <StatusBadge status={a.status} />
                </div>
                <p className="mt-3">{a.flags[0].reason}</p>
                <p className="mt-1 text-sm text-muted">{a.flags[0].message}.</p>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="Weekly numbers" intro={week && `Week starting ${formatDate(week)}, all accounts together.`}>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
          <Stat label="Total calls" value={formatNumber(numbers.totalCalls)} />
          <Stat
            label="Average answer rate"
            value={numbers.answeredPct === null ? "No data" : `${numbers.answeredPct}%`}
          />
          <Stat label="Accounts at risk" value={String(numbers.atRisk)} />
          <Stat label="Open feedback items" value={String(numbers.openFeedback)} />
        </dl>
      </Section>

      <Section title="All accounts">
        <AccountBoard accounts={accounts} />
      </Section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white p-4 sm:p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value}</dd>
    </div>
  );
}
