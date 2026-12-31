"use client";

import { useState } from "react";
import { saveCheckIn } from "@/app/actions";
import type { AccountOverview } from "@/db/queries";
import {
  MESSAGE_CHANNELS,
  TONES,
  draftLogEntry,
  draftMessage,
  type MessageChannel,
  type Tone,
} from "@/lib/check-in-message";
import { LIMITS } from "@/lib/validation";
import { CopyButton } from "./copy-button";
import { ActionForm, TextArea, inputClass } from "./form";
import { Card } from "./ui";

export function CheckInComposer({ account, today }: { account: AccountOverview; today: string }) {
  const [channel, setChannel] = useState<MessageChannel>("WhatsApp");
  const [tone, setTone] = useState<Tone>("friendly");
  // Edits are kept per channel and tone, so trying another tone never loses them.
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [entry, setEntry] = useState<{ summary?: string; nextStep?: string }>({});

  const key = `${channel}/${tone}`;
  const text = edits[key] ?? draftMessage(account, channel, tone);
  const suggested = draftLogEntry(account, channel);
  const isCall = channel === "call";

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <Card className="space-y-5">
        <h2 className="text-lg font-semibold">1. Write it</h2>
        <Choices legend="Channel" name="message-channel" options={MESSAGE_CHANNELS} value={channel} onChange={setChannel} />
        <Choices legend="Tone" name="message-tone" options={TONES} value={tone} onChange={setTone} />
        <div>
          <label htmlFor="message" className="text-sm font-medium">
            {isCall ? "Script" : "Message"}
          </label>
          <textarea
            id="message"
            rows={14}
            value={text}
            onChange={(e) => setEdits({ ...edits, [key]: e.target.value })}
            className={inputClass}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <CopyButton text={text} label={isCall ? "Copy script" : "Copy message"} />
          {key in edits && (
            <button
              type="button"
              onClick={() => setEdits(Object.fromEntries(Object.entries(edits).filter(([k]) => k !== key)))}
              className="cursor-pointer text-sm font-medium text-accent underline"
            >
              Undo my edits
            </button>
          )}
        </div>
      </Card>

      <Card className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold">2. Log it</h2>
          <p className="mt-1 text-sm text-muted">
            This demo never sends anything. {isCall ? "Make the call" : "Copy the message, send it"} yourself, then save
            it here.
          </p>
        </div>
        <ActionForm action={saveCheckIn} submitLabel={isCall ? "Mark call as done" : "Mark as sent"}>
          {(errors) => (
            <>
              <input type="hidden" name="accountId" value={account.id} />
              <input type="hidden" name="date" value={today} />
              <input type="hidden" name="channel" value={channel} />
              <TextArea
                label="Summary"
                name="summary"
                rows={4}
                maxLength={LIMITS.long}
                value={entry.summary ?? suggested.summary}
                onChange={(e) => setEntry({ ...entry, summary: e.target.value })}
                error={errors.summary}
              />
              <TextArea
                label="Next step"
                name="nextStep"
                rows={2}
                maxLength={LIMITS.short}
                value={entry.nextStep ?? suggested.nextStep}
                onChange={(e) => setEntry({ ...entry, nextStep: e.target.value })}
                error={errors.nextStep}
              />
              {errors.date && (
                <p className="text-sm font-medium text-red-800">The day has changed. Refresh this page and try again.</p>
              )}
            </>
          )}
        </ActionForm>
      </Card>
    </div>
  );
}

function Choices<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {(Object.keys(options) as T[]).map((key) => (
          <label
            key={key}
            className="cursor-pointer rounded-md border border-line px-3 py-2 text-sm has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={key}
              checked={key === value}
              onChange={() => onChange(key)}
              className="sr-only"
            />
            {options[key]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
