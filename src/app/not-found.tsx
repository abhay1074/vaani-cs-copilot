import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rounded-lg border border-line bg-white p-6">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted">There is nothing at this address.</p>
      <Link href="/" className="mt-4 inline-block font-medium text-accent underline">
        Go to the accounts list
      </Link>
    </div>
  );
}
