"use client";

import { useState } from "react";
import { secondaryButton } from "./button-styles";

export function CopyButton({ text, label }: { text: string; label: string }) {
  // Remembers what was copied, so the message goes away once the text changes.
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);
  const current = result?.text === text ? result : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult({ text, ok: true });
    } catch {
      setResult({ text, ok: false });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={copy} className={secondaryButton}>
        {label}
      </button>
      <span role="status" className="text-sm">
        {current && (current.ok ? "Copied." : "Your browser blocked copying. Select the text and copy it yourself.")}
      </span>
    </div>
  );
}
