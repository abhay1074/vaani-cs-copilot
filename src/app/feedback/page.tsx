import type { Metadata } from "next";
import Link from "next/link";
import { primaryButton } from "@/components/button-styles";
import { FeedbackStatus } from "@/components/feedback-status";
import { ProductNote } from "@/components/product-note";
import { Card, Tag } from "@/components/ui";
import { listFeedback } from "@/db/queries";
import { formatDate, todayIST } from "@/lib/dates";
import { groupByTheme, needsTelling, noteFileName, productNote } from "@/lib/feedback-board";
import { formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Feedback board" };

type Props = { searchParams: Promise<{ saved?: string | string[] }> };

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function FeedbackPage({ searchParams }: Props) {
  const items = await listFeedback();
  const groups = groupByTheme(items);
  const untold = items.filter(needsTelling).length;
  const today = todayIST();
  const justSaved = (await searchParams).saved === "feedback";

  return (
    <>
      {justSaved && (
        <p role="status" className="mb-6 rounded-lg border border-green-300 bg-green-50 p-4 text-green-900">
          Feedback added. It is on the board below.
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Feedback board</h1>
          <p className="mt-1 max-w-2xl text-muted">
            What customers said, grouped by theme for the product team. An item closes only when the customer has been
            told what happened.
          </p>
        </div>
        <Link href="/feedback/new" className={primaryButton}>
          Add feedback
        </Link>
      </div>

      {untold > 0 && (
        <p className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          {count(untold, "item has", "items have")} shipped, but the customer has not been told yet.
        </p>
      )}

      {groups.length === 0 ? (
        <Card className="mt-6">No feedback yet. Add the first thing a customer tells you.</Card>
      ) : (
        <div className="mt-6 space-y-6">
          {groups.map((g) => (
            <section key={g.theme} aria-label={g.theme} className="rounded-lg border border-line bg-white p-4 sm:p-6">
              <h2 className="text-lg font-semibold">{g.theme}</h2>
              <p className="mt-1 text-sm text-muted">
                {count(g.accounts.length, "account", "accounts")}, {count(g.mentions.length, "mention", "mentions")},{" "}
                {g.openCount} still open. {formatNumber(g.weeklyCalls)} calls last week across{" "}
                {g.accounts.length === 1 ? "this account" : "these accounts"}.
              </p>

              {g.mentions.length > 1 && (
                <figure className="mt-4 border-l-4 border-accent pl-4">
                  <blockquote className="text-lg">&ldquo;{g.topQuote.quote}&rdquo;</blockquote>
                  <figcaption className="mt-1 text-sm text-muted">
                    Top quote, from the {g.topQuote.saidBy.toLowerCase()} at {g.topQuote.accountName}
                  </figcaption>
                </figure>
              )}

              <ul className="mt-4 divide-y divide-line border-t border-line">
                {g.mentions.map((f) => (
                  <li key={f.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                    <div className="min-w-0">
                      <p className="break-words">&ldquo;{f.quote}&rdquo;</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                        <span>
                          {f.saidBy},{" "}
                          <Link href={`/accounts/${f.accountId}`} className="font-medium text-accent underline">
                            {f.accountName}
                          </Link>
                          , {formatDate(f.createdAt)}
                        </span>
                        <Tag>{f.severity} severity</Tag>
                      </p>
                    </div>
                    <div className="shrink-0 sm:w-52">
                      <FeedbackStatus id={f.id} status={f.status} quote={f.quote} />
                    </div>
                  </li>
                ))}
              </ul>

              <ProductNote theme={g.theme} note={productNote(g, today)} fileName={noteFileName(g.theme)} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
