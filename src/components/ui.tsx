import type { Status } from "@/lib/scoring";

export function Card({ className = "", ...props }: React.ComponentProps<"div">) {
  return <div className={`rounded-lg border border-line bg-white p-4 sm:p-5 ${className}`} {...props} />;
}

export function Section({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="mt-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      {intro && <p className="mt-1 text-sm text-muted">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block whitespace-nowrap rounded border border-line bg-page px-2 py-0.5 text-xs font-medium">
      {children}
    </span>
  );
}

// Each status has its own shape as well as its own colour and text.
const STATUS_STYLE: Record<Status, { className: string; shape: React.ReactNode }> = {
  Healthy: { className: "border-green-300 bg-green-50 text-green-900", shape: <circle cx="5" cy="5" r="4" /> },
  Watch: { className: "border-amber-300 bg-amber-50 text-amber-900", shape: <path d="M5 1 9.5 9h-9z" /> },
  "At risk": { className: "border-red-300 bg-red-50 text-red-900", shape: <path d="M1 1h8v8H1z" /> },
};

export function StatusBadge({ status }: { status: Status }) {
  const { className, shape } = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-medium ${className}`}
    >
      <svg viewBox="0 0 10 10" className="size-2.5 fill-current" aria-hidden="true">
        {shape}
      </svg>
      {status}
    </span>
  );
}
