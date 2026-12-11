import Link from "next/link";
import type { ReactNode } from "react";

export default function FounderLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/" className="font-serif text-2xl">
            Customer Validation
          </Link>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Phase 3 · local demo</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">{children}</main>
    </>
  );
}
