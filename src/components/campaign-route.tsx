"use client";

import { useParams } from "next/navigation";

import { CampaignEditor } from "@/components/campaign-editor";
import { ResultsView } from "@/components/results-view";
import { useDemoStore } from "@/lib/use-demo";

export function CampaignRoute({ mode }: { mode: "edit" | "review" | "results" }) {
  useDemoStore();
  const params = useParams<{ id: string }>();
  const raw = params.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (mode === "results") return <ResultsView campaignId={id} />;
  return <CampaignEditor campaignId={id} />;
}
