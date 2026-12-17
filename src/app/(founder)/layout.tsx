import Link from "next/link";
import type { ReactNode } from "react";

export default function FounderLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-4 sm:px-6">
          <Link href="/" className="font-serif text-2xl tracking-tight">
            Customer Validation
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}
