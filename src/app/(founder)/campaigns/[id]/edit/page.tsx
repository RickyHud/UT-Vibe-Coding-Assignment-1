import { Suspense } from "react";

import { CampaignRoute } from "@/components/campaign-route";

export default function EditCampaignPage() {
  return (
    <Suspense fallback={<p>Loading the campaign…</p>}>
      <CampaignRoute mode="edit" />
    </Suspense>
  );
}
