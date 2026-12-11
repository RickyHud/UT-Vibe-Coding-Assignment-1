import { Suspense } from "react";

import { CampaignEditor } from "@/components/campaign-editor";

export default function NewCampaignPage() {
  return (
    <Suspense fallback={<p>Loading the campaign form…</p>}>
      <CampaignEditor campaignId={null} />
    </Suspense>
  );
}
