import { Suspense } from "react";

import { CampaignRoute } from "@/components/campaign-route";
import { PUBLIC_DEMO_ID } from "@/lib/scenarios";

export function generateStaticParams() {
  return [{ id: PUBLIC_DEMO_ID }];
}

export const dynamicParams = process.env.STATIC_EXPORT === "1" ? false : true;

export default function EditCampaignPage() {
  return (
    <Suspense fallback={<p>Loading the campaign…</p>}>
      <CampaignRoute mode="edit" />
    </Suspense>
  );
}
