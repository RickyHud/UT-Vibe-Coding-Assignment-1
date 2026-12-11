import { Suspense } from "react";

import { CampaignRoute } from "@/components/campaign-route";

export default function ResultsPage() {
  return (
    <Suspense fallback={<p>Loading results…</p>}>
      <CampaignRoute mode="results" />
    </Suspense>
  );
}
