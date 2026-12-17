import { Suspense } from "react";

import { Dashboard } from "@/components/dashboard";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="px-4 py-8 text-sm text-muted">Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}
