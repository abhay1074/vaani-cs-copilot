"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  { href: "/", label: "Accounts", match: (path: string) => path === "/" || path.startsWith("/accounts") },
  { href: "/issues", label: "Issues", match: (path: string) => path.startsWith("/issues") },
  { href: "/feedback", label: "Feedback", match: (path: string) => path.startsWith("/feedback") },
  { href: "/about", label: "About", match: (path: string) => path === "/about" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="-mx-3 flex sm:mx-0 sm:gap-1">
      {PAGES.map(({ href, label, match }) => (
        <Link
          key={href}
          href={href}
          aria-current={match(path) ? "page" : undefined}
          className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:text-accent aria-[current]:bg-page aria-[current]:text-ink"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
