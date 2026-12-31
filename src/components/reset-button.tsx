"use client";

import { useState, useTransition } from "react";
import { resetDemo } from "@/app/actions";

export function ResetButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function onClick() {
    if (!window.confirm("Put the sample data back to how it started? Any changes made in this demo will be lost.")) return;
    setMessage("");
    startTransition(async () => {
      const result = await resetDemo().catch(() => ({ ok: false }));
      setMessage(result.ok ? "Demo data reset." : "Could not reset. Please try again.");
    });
  }

  return (
    <div className="flex items-center">
      <span role="status" className={`text-sm text-muted ${message ? "mr-3" : ""}`}>
        {message}
      </span>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="cursor-pointer rounded-md border border-line bg-white px-3 py-2 text-sm font-medium hover:border-accent hover:text-accent disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Resetting…" : "Reset demo data"}
      </button>
    </div>
  );
}
