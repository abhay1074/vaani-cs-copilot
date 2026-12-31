"use client";

import { saveFeedback } from "@/app/actions";
import { SEVERITIES, THEMES } from "@/db/schema";
import { LIMITS } from "@/lib/validation";
import { ActionForm, SelectInput, TextArea, TextInput } from "./form";

export function NewFeedbackForm({ accounts, accountId }: { accounts: { id: string; name: string }[]; accountId: string }) {
  return (
    <ActionForm action={saveFeedback} submitLabel="Add feedback">
      {(errors) => (
        <>
          <SelectInput label="Account" name="accountId" defaultValue={accountId} error={errors.accountId}>
            <option value="">Choose an account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </SelectInput>
          <TextArea
            label="What they said"
            name="quote"
            hint="Their own words, not a summary. Made-up quotes only in this demo."
            maxLength={LIMITS.short}
            error={errors.quote}
          />
          <TextInput
            label="Who said it"
            name="saidBy"
            hint="A role, not a name. For example: Sales manager."
            maxLength={LIMITS.name}
            error={errors.saidBy}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectInput label="Theme" name="theme" defaultValue="" error={errors.theme}>
              <option value="">Choose a theme</option>
              {THEMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </SelectInput>
            <SelectInput label="Severity" name="severity" defaultValue="medium" error={errors.severity}>
              {SEVERITIES.toReversed().map((s) => (
                <option key={s} value={s}>
                  {s[0].toUpperCase() + s.slice(1)}
                </option>
              ))}
            </SelectInput>
          </div>
        </>
      )}
    </ActionForm>
  );
}
