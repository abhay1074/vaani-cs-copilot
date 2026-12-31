"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-lg border border-line bg-white p-6">
      <h1 className="text-xl font-semibold">This page could not load</h1>
      <p className="mt-2 text-muted">Something went wrong while reading the sample data. Trying again usually fixes it.</p>
      <button type="button" onClick={reset} className="mt-4 cursor-pointer rounded-md bg-accent px-4 py-2 text-sm font-medium text-white">
        Try again
      </button>
    </div>
  );
}
