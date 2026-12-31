"use client";

import { saveCheckIn } from "@/app/actions";
import { CHANNELS } from "@/db/schema";
import { LIMITS } from "@/lib/validation";
import { ActionForm, SelectInput, TextArea, TextInput } from "./form";

const CHANNEL_LABELS: Record<(typeof CHANNELS)[number], string> = {
  call: "Call",
  WhatsApp: "WhatsApp",
  email: "Email",
  meeting: "Meeting",
};

export function LogCheckInForm({ accountId, today }: { accountId: string; today: string }) {
  return (
    <ActionForm action={saveCheckIn} submitLabel="Save check-in">
      {(errors) => (
        <>
          <input type="hidden" name="accountId" value={accountId} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Date" name="date" type="date" defaultValue={today} max={today} error={errors.date} />
            <SelectInput label="How you talked" name="channel" error={errors.channel}>
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {CHANNEL_LABELS[c]}
                </option>
              ))}
            </SelectInput>
          </div>
          <TextArea label="What you talked about" name="summary" rows={4} maxLength={LIMITS.long} error={errors.summary} />
          <TextArea label="Next step" name="nextStep" rows={2} maxLength={LIMITS.short} error={errors.nextStep} />
        </>
      )}
    </ActionForm>
  );
}
