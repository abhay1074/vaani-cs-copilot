import type { Metadata } from "next";
import { AccountFormHeader, loadAccountOr404 } from "@/components/account-form-page";
import { CheckInComposer } from "@/components/check-in-composer";
import { todayIST } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Draft check-in message" };

export default async function CheckInPage({ params }: { params: Promise<{ id: string }> }) {
  const account = await loadAccountOr404(params);
  return (
    <>
      <AccountFormHeader account={account} title={`Check in with ${account.name}`} />
      <CheckInComposer account={account} today={todayIST()} />
    </>
  );
}
