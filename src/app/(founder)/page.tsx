import { Suspense } from "react";

import { Dashboard } from "@/components/dashboard";

export default function HomePage() {
  return (
    <Suspense fallback={<p>Loading campaigns…</p>}>
      <Dashboard />
    </Suspense>
  );
}
