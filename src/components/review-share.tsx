"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { DemoBanner } from "@/components/demo-banner";
import { Button, Panel, SourceBadge } from "@/components/ui";
import { buildFictionalSessions } from "@/lib/insights";
import { replaceFictionalSessions, saveCampaign } from "@/lib/storage";
import { useDemoStore } from "@/lib/use-demo";

export function ReviewShare({ campaignId }: { campaignId: string }) {
  const store = useDemoStore();
  const campaign = store.campaigns.find((item) => item.id === campaignId);
  const [copied, setCopied] = useState(false);
  const origin = window.location.origin;

  if (!campaign) return <p>This demonstration campaign is not stored in this browser.</p>;
  if (!campaign.strategy) {
    return (
      <p>
        Generate a strategy before review. <Link href={`/campaigns/${campaign.id}/edit`}>Return to Create Campaign</Link>
      </p>
    );
  }

  const strategy = campaign.strategy;
  const link = `${origin}/i/${campaign.id}`;
  const published = campaign.status === "published";

  function publish() {
    if (!campaign?.strategy) return;
    const next = {
      ...campaign,
      status: "published" as const,
      publishedGuide: campaign.strategy.questions,
      publishedAt: campaign.publishedAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveCampaign(next);
    replaceFictionalSessions(next.id, buildFictionalSessions(next));
  }

  async function copyLink() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <div className="space-y-6">
      <DemoBanner>
        {strategy.simulated
          ? "Scripted demonstration strategy. Publishing stores it in this browser. The interview and the insight labels are not live model output."
          : `Live AI research strategy${strategy.model ? ` from ${strategy.model}` : ""}. Publishing stores this guide in the browser. The participant interview and the insight labels stay scripted, and this page does not invent customer quotes.`}
      </DemoBanner>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-dark">Review & Share</p>
          <h1 className="font-serif text-4xl">{strategy.title}</h1>
        </div>
        <Link href={`/campaigns/${campaign.id}/edit`} className="text-sm font-semibold text-accent-dark">
          Edit objectives and questions
        </Link>
      </div>
      <Panel className="space-y-3">
        <p>{strategy.summary}</p>
        <p className="text-sm">
          Audience: {strategy.audience} <SourceBadge source={strategy.audienceSource} />
        </p>
        <p className="text-sm">
          {strategy.questions.length} approved questions · about {strategy.estimatedMinutes} minutes ·{" "}
          {strategy.simulated ? `scripted ${strategy.scenarioLabel}` : `live AI strategy${strategy.model ? ` · ${strategy.model}` : ""}`}
        </p>
      </Panel>
      <Panel>
        <h2 className="font-serif text-2xl">Assumptions</h2>
        <ul className="mt-3 space-y-3">
          {strategy.assumptions.map((assumption) => (
            <li key={assumption.id} className="text-sm leading-6">
              <SourceBadge source={assumption.source} />
              <span className="mt-1 block">{assumption.text}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className="space-y-4">
        <h2 className="font-serif text-2xl">Approved interview guide</h2>
        {strategy.questions.map((question, index) => {
          const objective = strategy.objectives.find((item) => item.key === question.objectiveKey);
          return (
            <article key={question.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
              <p className="font-semibold">
                {index + 1}. {question.text}
              </p>
              <p className="mt-1 text-sm text-muted">{question.rationale}</p>
              <p className="mt-1 text-sm">Objective: {objective?.text ?? "Unlinked"}</p>
            </article>
          );
        })}
      </Panel>
      <Panel className="space-y-4">
        <h2 className="font-serif text-2xl">{published ? "Demonstration link" : "Publish demonstration campaign"}</h2>
        <p className="text-sm text-muted">
          Publishing saves this guide for new participants. A scripted demonstration can include sample transcripts. A live strategy does not add fictional customer quotes. Nothing is sent to a database.
        </p>
        <Button type="button" onClick={publish}>
          {published ? "Update published guide" : "Publish demonstration campaign"}
        </Button>
        {published && origin ? (
          <div className="grid gap-4 md:grid-cols-[1fr_220px] md:items-center">
            <div className="space-y-3">
              <p className="break-all rounded-2xl bg-paper px-3 py-2 text-sm">{link}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={copyLink}>
                  {copied ? "Copied" : "Copy interview link"}
                </Button>
                <Link href={`/i/${campaign.id}`} className="rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold">
                  Preview participant interview
                </Link>
                <Link href={`/campaigns/${campaign.id}/results`} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
                  View results
                </Link>
              </div>
            </div>
            <QrPreview url={link} />
          </div>
        ) : null}
      </Panel>
    </div>
  );
}

function QrPreview({ url }: { url: string }) {
  const [svg, setSvg] = useState("");

  useEffect(() => {
    let cancel = false;
    void import("qrcode").then(async (QR) => {
      const markup = await QR.toString(url, {
        type: "svg",
        margin: 1,
        width: 220,
        color: { dark: "#1c1915", light: "#fffdf8" },
      });
      if (!cancel) setSvg(markup);
    });
    return () => {
      cancel = true;
    };
  }, [url]);

  return (
    <div className="rounded-2xl border border-line bg-card p-3" aria-label="QR code for the interview link">
      {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <p className="text-sm text-muted">Preparing QR code…</p>}
    </div>
  );
}
