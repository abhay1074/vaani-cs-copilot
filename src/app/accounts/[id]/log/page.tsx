import type { Metadata } from "next";
import { AccountFormHeader, loadAccountOr404 } from "@/components/account-form-page";
import { LogCheckInForm } from "@/components/log-check-in-form";
import { Card } from "@/components/ui";
import { todayIST } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Log a check-in" };

export default async function LogCheckInPage({ params }: { params: Promise<{ id: string }> }) {
  const account = await loadAccountOr404(params);
  return (
    <>
      <AccountFormHeader account={account} title={`Log a check-in with ${account.name}`} />
      <Card className="mt-6 max-w-2xl">
        <LogCheckInForm accountId={account.id} today={todayIST()} />
      </Card>
    </>
  );
}
