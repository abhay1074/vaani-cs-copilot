import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/nav";
import { ResetButton } from "@/components/reset-button";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Vaani CS Copilot (demo)", template: "%s | Vaani CS Copilot (demo)" },
  description:
    "A demo of how a Customer Success Associate could run weekly check-ins on live voice AI accounts. All data is made up.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-white focus:p-2"
        >
          Skip to content
        </a>
        <p
          role="note"
          className="border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-950"
        >
          Sample data. Everything here is made up for this demo.
        </p>
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <Link href="/" className="text-lg font-semibold">
                Vaani CS Copilot
              </Link>
              <Nav />
            </div>
            <ResetButton />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="outline-none mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
          A personal demo by Abhay Yadav. Not an official Vaani product and not connected to Vaani&apos;s systems.
        </footer>
      </body>
    </html>
  );
}
