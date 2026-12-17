"use client";

import Link from "next/link";

import { EvidenceBadge, Panel } from "@/components/ui";
import { buildInsights } from "@/lib/insights";
import { useDemoStore } from "@/lib/use-demo";

export function ResultsView({ campaignId }: { campaignId: string }) {
  const store = useDemoStore();
  const campaign = store.campaigns.find((item) => item.id === campaignId);
  if (!campaign) return <p>This demonstration campaign is not stored in this browser.</p>;

  const sessions = store.sessions.filter((session) => session.campaignId === campaign.id);
  const completed = sessions.filter((session) => session.status === "completed");
  const incomplete = sessions.filter((session) => session.status !== "completed");
  const insights = buildInsights(campaign, sessions);
  const scripted = sessions.filter((session) => session.fictional);
  const browserSessions = sessions.filter((session) => !session.fictional);

  return (
    <div className="space-y-6">
      <p className="text-sm leading-6 text-muted">
        These labels use a fixed rule on interviews stored in this browser. They are not a live analysis, and a few interviews do not prove the idea.
      </p>
      <div>
        <h1 className="font-serif text-4xl tracking-tight">{campaign.strategy?.title ?? "Campaign results"}</h1>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-sm text-muted">Total interviews</p>
          <p className="font-serif text-3xl">{sessions.length}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted">Completed</p>
          <p className="font-serif text-3xl">{completed.length}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted">Incomplete</p>
          <p className="font-serif text-3xl">{incomplete.length}</p>
        </Panel>
      </div>
      <Panel>
        <h2 className="font-serif text-2xl">Research objectives</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
          {(campaign.strategy?.objectives ?? []).map((objective) => (
            <li key={objective.id}>{objective.text}</li>
          ))}
        </ul>
      </Panel>
      <section className="space-y-4">
        <h2 className="font-serif text-2xl">Assumption evidence</h2>
        {insights.map((insight) => (
          <Panel key={insight.assumptionId} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <EvidenceBadge value={insight.classification} />
            </div>
            <p className="font-semibold">{insight.text}</p>
            <p className="text-sm text-muted">Objective: {insight.objectiveText}</p>
            {insight.quotes.length === 0 ? (
              <p className="text-sm">No participant statements are linked to this assumption yet.</p>
            ) : (
              <ul className="space-y-3">
                {insight.quotes.map((quote, index) => (
                  <li key={`${quote.participantLabel}-${index}`} className="rounded-2xl bg-paper px-3 py-2 text-sm">
                    <p>“{quote.text}”</p>
                    <p className="mt-1 text-muted">
                      {quote.participantLabel}
                      {quote.fictional ? " · sample" : " · this browser"}
                      {" · "}
                      {quote.questionText}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ))}
      </section>
      <TranscriptGroup title="Scripted sample transcripts" empty="Publish the campaign to add fictional sample transcripts." sessions={scripted} />
      <TranscriptGroup title="Interviews from this browser" empty="Complete a participant interview in this browser to see it here." sessions={browserSessions} />
      <Link href={`/campaigns/${campaign.id}/edit`} className="inline-block text-sm font-semibold text-accent-dark">
        Back to interview
      </Link>
    </div>
  );
}

function TranscriptGroup({
  title,
  empty,
  sessions,
}: {
  title: string;
  empty: string;
  sessions: {
    id: string;
    participantLabel: string;
    fictional: boolean;
    status: string;
    answers: { questionText: string; text: string; followUpText: string | null; skipped: boolean }[];
  }[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-2xl">{title}</h2>
      {sessions.length === 0 ? <p className="text-sm text-muted">{empty}</p> : null}
      {sessions.map((session) => (
        <details key={session.id} className="rounded-3xl border border-line bg-card p-4" open>
          <summary className="cursor-pointer font-semibold">
            {session.participantLabel} · {session.status.replace("_", " ")}
            {session.fictional ? " · sample" : ""}
          </summary>
          <ol className="mt-3 space-y-3 text-sm">
            {session.answers.map((answer, index) => (
              <li key={`${session.id}-${index}`}>
                <p className="font-semibold">{answer.questionText}</p>
                <p>{answer.skipped ? "Skipped" : answer.text}</p>
                {answer.followUpText ? <p className="text-muted">Follow-up: {answer.followUpText}</p> : null}
              </li>
            ))}
          </ol>
        </details>
      ))}
    </section>
  );
}
