"use client";

import { secondaryButton } from "./button-styles";
import { CopyButton } from "./copy-button";

export function ProductNote({ theme, note, fileName }: { theme: string; note: string; fileName: string }) {
  function download() {
    const url = URL.createObjectURL(new Blob([note], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <details className="mt-5 border-t border-line pt-4">
      <summary className="cursor-pointer text-sm font-medium text-accent">Product note for {theme}</summary>
      <pre className="my-4 max-h-96 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-line bg-page p-4 font-mono text-sm" tabIndex={0}>
        {note}
      </pre>
      <div className="flex flex-wrap items-start gap-3">
        <button type="button" onClick={download} className={secondaryButton}>
          Download as markdown
        </button>
        <CopyButton text={note} label="Copy note" />
      </div>
    </details>
  );
}
