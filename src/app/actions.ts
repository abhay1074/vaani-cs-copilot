"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, resetDemoData } from "@/db";
import { addCheckIn, addFeedback, addIssue, updateFeedbackStatus, updateIssue } from "@/db/mutations";
import { todayIST } from "@/lib/dates";
import {
  parseCheckIn,
  parseFeedback,
  parseFeedbackStatus,
  parseIssue,
  parseIssueUpdate,
  type FieldErrors,
} from "@/lib/validation";

export type FormState = { errors?: FieldErrors; saved?: boolean };

const failed = (message: string): FormState => ({ errors: { form: message } });
const refresh = () => revalidatePath("/", "layout");

/** Runs a database change and turns any crash into a plain message. */
async function attempt<T>(work: () => Promise<T>): Promise<{ result: T } | FormState> {
  try {
    return { result: await work() };
  } catch (error) {
    console.error("Save failed", error);
    return failed("Could not save. Please try again.");
  }
}

export async function resetDemo(): Promise<{ ok: boolean }> {
  const outcome = await attempt(async () => resetDemoData(await getDb()));
  if (!("result" in outcome)) return { ok: false };
  refresh();
  return { ok: true };
}

export async function saveCheckIn(_: FormState, data: FormData): Promise<FormState> {
  const input = parseCheckIn(data, todayIST());
  if (!input.ok) return { errors: input.errors };
  const outcome = await attempt(async () => addCheckIn(await getDb(), input.value));
  if (!("result" in outcome)) return outcome;
  if (!outcome.result) return failed("This account no longer exists.");
  refresh();
  redirect(`/accounts/${encodeURIComponent(input.value.accountId)}?saved=check-in`);
}

export async function saveIssue(_: FormState, data: FormData): Promise<FormState> {
  const today = todayIST();
  const input = parseIssue(data, today);
  if (!input.ok) return { errors: input.errors };
  const outcome = await attempt(async () => addIssue(await getDb(), input.value, today));
  if (!("result" in outcome)) return outcome;
  if (outcome.result === null) return { errors: { accountId: "Choose an account from the list." } };
  refresh();
  redirect(`/issues/${outcome.result}`);
}

export async function saveIssueUpdate(_: FormState, data: FormData): Promise<FormState> {
  const input = parseIssueUpdate(data);
  if (!input.ok) return { errors: input.errors };
  const outcome = await attempt(async () => updateIssue(await getDb(), input.value));
  if (!("result" in outcome)) return outcome;
  if (!outcome.result) return failed("This issue no longer exists. The demo data may have been reset.");
  refresh();
  return { saved: true };
}

export async function saveFeedback(_: FormState, data: FormData): Promise<FormState> {
  const input = parseFeedback(data);
  if (!input.ok) return { errors: input.errors };
  const outcome = await attempt(async () => addFeedback(await getDb(), input.value, todayIST()));
  if (!("result" in outcome)) return outcome;
  if (!outcome.result) return { errors: { accountId: "Choose an account from the list." } };
  refresh();
  redirect("/feedback?saved=feedback");
}

export async function saveFeedbackStatus(data: FormData): Promise<FormState> {
  const input = parseFeedbackStatus(data);
  if (!input.ok) return failed("Could not save. Please try again.");
  const outcome = await attempt(async () => updateFeedbackStatus(await getDb(), input.value));
  if (!("result" in outcome)) return outcome;
  if (!outcome.result) return failed("This item no longer exists. The demo data may have been reset.");
  refresh();
  return { saved: true };
}
