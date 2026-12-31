"use client";

import { useState, useTransition } from "react";
import { saveFeedbackStatus } from "@/app/actions";
import { FEEDBACK_STATUSES } from "@/db/schema";

/** Saves as soon as a new status is picked. */
export function FeedbackStatus({ id, status, quote }: { id: number; status: string; quote: string }) {
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  function change(next: string) {
    setPicked(next);
    setMessage("");
    const data = new FormData();
    data.set("id", String(id));
    data.set("status", next);
    startTransition(async () => {
      const result = await saveFeedbackStatus(data).catch(() => ({
        errors: { form: "Could not save. Please try again." },
      }));
      setMessage(result.errors?.form ?? "Saved.");
      setPicked(null); // back to the stored value, which is now up to date
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={`Status of "${quote}"`}
        value={picked ?? status}
        onChange={(e) => change(e.target.value)}
        className="rounded-md border border-line bg-white px-2 py-1.5 text-base sm:text-sm"
      >
        {FEEDBACK_STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <span role="status" className="text-sm text-muted">
        {pending ? "Saving…" : message}
      </span>
    </div>
  );
}
