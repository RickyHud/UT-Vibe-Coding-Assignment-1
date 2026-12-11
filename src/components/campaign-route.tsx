"use client";

import { useParams } from "next/navigation";

import { CampaignEditor } from "@/components/campaign-editor";
import { ResultsView } from "@/components/results-view";
import { ReviewShare } from "@/components/review-share";
import { useDemoStore } from "@/lib/use-demo";

export function CampaignRoute({ mode }: { mode: "edit" | "review" | "results" }) {
  useDemoStore();
  const params = useParams<{ id: string }>();
  const raw = params.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (mode === "edit") return <CampaignEditor campaignId={id} />;
  if (mode === "review") return <ReviewShare campaignId={id} />;
  return <ResultsView campaignId={id} />;
}
