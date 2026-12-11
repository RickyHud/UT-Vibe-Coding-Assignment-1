import { Suspense } from "react";

import { CampaignRoute } from "@/components/campaign-route";

export default function ReviewPage() {
  return (
    <Suspense fallback={<p>Loading review…</p>}>
      <CampaignRoute mode="review" />
    </Suspense>
  );
}
