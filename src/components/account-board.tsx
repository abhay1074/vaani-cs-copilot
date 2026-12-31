"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { AccountOverview } from "@/db/queries";
import { SORTS, STATUSES, filterAndSort, parseFilters } from "@/lib/dashboard";
import { formatDaysAgo, formatNumber } from "@/lib/format";
import { Fact, StatusBadge } from "./ui";

export function AccountBoard({ accounts }: { accounts: AccountOverview[] }) {
  const params = useSearchParams();
  const useCases = [...new Set(accounts.map((a) => a.useCase))].sort();
  const filters = parseFilters(params, useCases);
  const shown = filterAndSort(accounts, filters);

  // Filters live in the page address, so Back and shared links keep them.
  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  return (
    <>
      <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
        <Select label="Status" value={filters.status ?? ""} onChange={(v) => setParam("status", v)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Select label="Use case" value={filters.useCase ?? ""} onChange={(v) => setParam("useCase", v)}>
          <option value="">All use cases</option>
          {useCases.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </Select>
        <Select label="Sort by" value={filters.sort} onChange={(v) => setParam("sort", v === "risk" ? "" : v)}>
          {Object.entries(SORTS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
        <p role="status" className="text-sm text-muted sm:ml-auto sm:pb-2">
          Showing {shown.length} of {accounts.length} accounts
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="mt-4 rounded-lg border border-line bg-white p-6">
          <p>No accounts match these filters.</p>
          <button
            type="button"
            onClick={() => window.history.replaceState(null, "", window.location.pathname)}
            className="mt-2 cursor-pointer font-medium text-accent underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a) => (
            <li
              key={a.id}
              className="relative flex flex-col rounded-lg border border-line bg-white p-4 focus-within:border-accent hover:border-accent"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">
                  {/* The link covers the whole card. */}
                  <Link href={`/accounts/${a.id}`} className="after:absolute after:inset-0 after:rounded-lg">
                    {a.name}
                  </Link>
                </h3>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-sm text-muted">{a.useCase}</p>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                <Fact label="Health score" value={`${a.score} of 100`} />
                <Fact label="Last check-in" value={formatDaysAgo(a.daysSinceCheckIn)} />
                <Fact label="Calls" value={a.latestWeek ? formatNumber(a.latestWeek.calls) : "No data"} />
                <Fact label="Answer rate" value={a.latestWeek ? `${a.latestWeek.answeredPct}%` : "No data"} />
                <Fact label="Handoff rate" value={a.latestWeek ? `${a.latestWeek.handoffPct}%` : "No data"} />
              </dl>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block w-full rounded-md border border-line bg-white px-3 py-2 text-base font-normal sm:text-sm"
      >
        {children}
      </select>
    </label>
  );
}
