"use client";

import Link from "next/link";

import { DemoBanner } from "@/components/demo-banner";
import { Button, Panel } from "@/components/ui";
import { clearDemo } from "@/lib/storage";
import { useDemoStore } from "@/lib/use-demo";
import type { Campaign } from "@/lib/types";

function countFor(campaignId: string, sessions: { campaignId: string; status: string }[]) {
  const related = sessions.filter((session) => session.campaignId === campaignId);
  const completed = related.filter((session) => session.status === "completed").length;
  return { total: related.length, completed, incomplete: related.length - completed };
}

function CampaignCard({
  campaign,
  counts,
}: {
  campaign: Campaign;
  counts: { total: number; completed: number; incomplete: number };
}) {
  const title = campaign.strategy?.title ?? "Untitled draft";
  return (
    <article className="rounded-2xl border border-line bg-paper/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl">{title}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted">{campaign.prompt}</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">
            {campaign.strategy?.simulated === false ? "Live AI strategy" : campaign.strategy ? "Scripted strategy" : "No strategy yet"}
          </p>
        </div>
        <p className="text-sm text-muted">
          {counts.total} interviews · {counts.completed} completed · {counts.incomplete} incomplete
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/campaigns/${campaign.id}/edit`} className="rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold">
          {campaign.strategy ? "Edit strategy" : "Continue draft"}
        </Link>
        <Link href={`/campaigns/${campaign.id}/review`} className="rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold">
          Review & Share
        </Link>
        <Link href={`/campaigns/${campaign.id}/results`} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          Results
        </Link>
      </div>
    </article>
  );
}

export function Dashboard() {
  const store = useDemoStore();
  const drafts = store.campaigns.filter((campaign) => campaign.status === "draft");
  const published = store.campaigns.filter((campaign) => campaign.status === "published");
  const interviews = store.sessions.length;
  const completed = store.sessions.filter((session) => session.status === "completed").length;

  return (
    <div className="space-y-6">
      <DemoBanner>
        Interviews and insight labels are scripted demonstrations stored in this browser. Create Campaign can call a live research strategist when the server has an API key. A failed live request is not replaced with a scripted strategy.
      </DemoBanner>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-dark">Founder dashboard</p>
          <h1 className="mt-1 font-serif text-4xl">Campaigns</h1>
          <p className="mt-2 max-w-2xl text-muted">
            Describe an idea, review a research strategy, publish a demonstration link, and read simulated insights.
          </p>
        </div>
        <Link href="/campaigns/new" className="rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white">
          Create campaign
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-sm text-muted">Campaigns</p>
          <p className="font-serif text-3xl">{store.campaigns.length}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted">Published</p>
          <p className="font-serif text-3xl">{published.length}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted">Interviews</p>
          <p className="font-serif text-3xl">{interviews}</p>
          <p className="text-sm text-muted">{completed} completed</p>
        </Panel>
      </div>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Drafts</h2>
        {drafts.length === 0 ? (
          <p className="text-sm text-muted">No drafts yet. Create a campaign from a natural-language description.</p>
        ) : (
          drafts.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} counts={countFor(campaign.id, store.sessions)} />
          ))
        )}
      </section>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Published</h2>
        {published.length === 0 ? (
          <p className="text-sm text-muted">Published demonstration campaigns will appear here with their interview counts.</p>
        ) : (
          published.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} counts={countFor(campaign.id, store.sessions)} />
          ))
        )}
      </section>
      {store.campaigns.length > 0 ? (
        <Button variant="ghost" onClick={() => clearDemo()}>
          Clear demonstration data
        </Button>
      ) : null}
    </div>
  );
}
