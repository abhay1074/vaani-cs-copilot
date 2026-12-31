"use client";

import { saveIssue, saveIssueUpdate } from "@/app/actions";
import { ISSUE_STATUSES, SEVERITIES } from "@/db/schema";
import { LIMITS } from "@/lib/validation";
import { ActionForm, SelectInput, TextArea, TextInput } from "./form";

const SEVERITY_LABELS: Record<(typeof SEVERITIES)[number], string> = {
  high: "High: happening now",
  medium: "Medium: has a workaround",
  low: "Low: small or rare",
};

export function NewIssueForm({
  accounts,
  accountId,
  today,
}: {
  accounts: { id: string; name: string }[];
  accountId: string;
  today: string;
}) {
  return (
    <ActionForm action={saveIssue} submitLabel="Create issue note">
      {(errors) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectInput label="Account" name="accountId" defaultValue={accountId} error={errors.accountId}>
              <option value="">Choose an account</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </SelectInput>
            <SelectInput label="Severity" name="severity" defaultValue="medium" error={errors.severity}>
              {SEVERITIES.toReversed().map((s) => (
                <option key={s} value={s}>
                  {SEVERITY_LABELS[s]}
                </option>
              ))}
            </SelectInput>
          </div>
          <TextArea
            label="What the customer saw"
            name="description"
            hint="Describe it the way they would, not what you think the cause is."
            rows={4}
            maxLength={LIMITS.long}
            error={errors.description}
          />
          <TextInput label="When it started" name="startedAt" type="date" defaultValue={today} max={today} error={errors.startedAt} />
          <TextInput
            label="Example call IDs (optional)"
            name="exampleCallIds"
            hint="Made-up IDs only, separated by commas. For example DEMO-CALL-1001, DEMO-CALL-1002."
            maxLength={LIMITS.long}
            error={errors.exampleCallIds}
          />
          <TextArea
            label="What you already checked"
            name="alreadyChecked"
            hint="So the engineer does not repeat your work."
            rows={3}
            maxLength={LIMITS.long}
            error={errors.alreadyChecked}
          />
        </>
      )}
    </ActionForm>
  );
}

export function IssueStatusForm({ id, status, notes }: { id: number; status: string; notes: string }) {
  return (
    <ActionForm action={saveIssueUpdate} submitLabel="Save status">
      {(errors) => (
        <>
          <input type="hidden" name="id" value={id} />
          <SelectInput label="Status" name="status" defaultValue={status} error={errors.status}>
            {ISSUE_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </SelectInput>
          <TextArea label="Notes from engineering (optional)" name="notes" defaultValue={notes} maxLength={LIMITS.long} error={errors.notes} />
        </>
      )}
    </ActionForm>
  );
}
