"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui";
import {
  askClarification,
  createLiveSession,
  endInterview,
  progressLabel,
  sendAnswer,
  skipQuestion,
} from "@/lib/interview";
import { getStore, saveSession } from "@/lib/storage";
import { useDemoStore } from "@/lib/use-demo";
import type { InterviewSession } from "@/lib/types";

export function InterviewApp() {
  const params = useParams<{ id: string }>();
  const rawId = params.id;
  const campaignId = Array.isArray(rawId) ? rawId[0] : rawId;
  const store = useDemoStore();
  const campaign = store.campaigns.find((item) => item.id === campaignId);
  const guide = campaign?.publishedGuide ?? campaign?.strategy?.questions ?? [];
  const guideKey = guide.map((question) => question.id).join(",");
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    if (!campaignId) return;
    const handle = window.setTimeout(() => {
      const key = storageKey(campaignId);
      const saved = window.sessionStorage.getItem(key);
      const found = saved
        ? getStore().sessions.find((item) => item.id === saved && !item.fictional)
        : undefined;
      if (found) {
        setSession(found);
        setReady(true);
        return;
      }
      if (guide.length === 0) {
        setSession(null);
        setReady(true);
        return;
      }
      const created = createLiveSession(campaignId, guide);
      window.sessionStorage.setItem(key, created.id);
      saveSession(created);
      setSession(created);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(handle);
    // The guide snapshot is fixed when the session starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId, guideKey]);

  if (!campaign) {
    return <p className="p-6">This demonstration interview is not stored in this browser.</p>;
  }
  if (!ready) {
    return <p className="p-6">Loading the interview…</p>;
  }
  if (guide.length === 0 || !session) {
    return <p className="p-6">This campaign does not have interview questions yet.</p>;
  }

  const question = session.guide[session.questionIndex];
  const active = session.status === "in_progress";
  const asking = session.phase === "asking";
  const multi = Boolean(question?.allowMultiple);
  const fraction = session.guide.length
    ? Math.min(1, (session.questionIndex + (session.phase === "followup" ? 0.5 : session.phase === "asking" ? 0.15 : 1)) / session.guide.length)
    : 0;

  function commit(next: InterviewSession, clearDraft = false) {
    saveSession(next);
    setSession(next);
    if (clearDraft) setDraft("");
    setConfirmEnd(false);
  }

  function startAnother() {
    const created = createLiveSession(campaign!.id, guide);
    window.sessionStorage.setItem(storageKey(campaign!.id), created.id);
    commit(created, true);
  }

  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col bg-paper">
      <header className="shrink-0 space-y-3 border-b border-line bg-card px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-serif text-xl tracking-tight">{campaign.strategy?.title ?? "Customer interview"}</h1>
          <p className="shrink-0 text-xs text-muted">{progressLabel(session)}</p>
        </div>
        <div className="h-1.5 rounded-full bg-chip">
          <div className="h-1.5 rounded-full bg-accent" style={{ width: `${fraction * 100}%` }} />
        </div>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <p className="text-sm leading-6 text-muted">
          Practice interview. Answers stay in this browser and are not a customer finding.
        </p>
        {campaign.status === "draft" ? (
          <p className="text-sm text-muted">Preview. The questions can still change before you share them.</p>
        ) : null}
        {session.messages.map((message) => (
          <p
            key={message.id}
            className={
              message.role === "participant"
                ? "ml-8 rounded-2xl rounded-br-md bg-ink px-3 py-2 text-sm text-white"
                : message.role === "note"
                  ? "text-center text-xs text-muted"
                  : "mr-8 rounded-2xl rounded-bl-md bg-pine-soft px-3 py-2 text-sm text-pine"
            }
          >
            {message.text}
          </p>
        ))}
        {session.status === "completed" ? (
          <FinishCard
            title="Interview complete"
            body="Saved in this browser. A single conversation does not validate the idea."
            campaignId={campaign.id}
            onAgain={startAnother}
          />
        ) : null}
        {session.status === "ended_early" ? (
          <FinishCard
            title="Interview ended early"
            body="Partial answers were saved in this browser."
            campaignId={campaign.id}
            onAgain={startAnother}
          />
        ) : null}
      </div>
      {active && question ? (
        <form
          className="shrink-0 space-y-3 border-t border-line bg-card px-4 py-3"
          onSubmit={(event) => {
            event.preventDefault();
            commit(sendAnswer(session, draft), true);
          }}
        >
          {asking ? (
            <div className="flex flex-wrap gap-2">
              {multi ? <p className="w-full text-xs text-muted">Select every option that fits.</p> : null}
              {question.suggestions.map((suggestion) => {
                const selected = draft
                  .split("\n")
                  .map((line) => line.trim())
                  .includes(suggestion.text);
                return (
                  <button
                    key={suggestion.text}
                    type="button"
                    aria-pressed={multi ? selected : undefined}
                    onClick={() => setDraft(toggleSuggestion(draft, suggestion.text, multi))}
                    className={`rounded-full border px-3 py-2 text-left text-sm transition duration-200 ease-out active:scale-[0.98] motion-reduce:transform-none ${selected && multi ? "border-ink bg-ink text-white" : "border-line bg-chip"}`}
                  >
                    {suggestion.text}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted">Answer the follow-up in your own words, or skip it.</p>
          )}
          <label className="block text-xs font-semibold text-muted" htmlFor="reply">
            {multi && asking ? "Edit the selected replies or add your own" : "Edit a suggestion or write your own reply"}
          </label>
          <textarea
            id="reply"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={3}
            className="w-full rounded-2xl border border-line bg-paper px-3 py-2 text-base"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!draft.trim()}>
              Send
            </Button>
            <Button type="button" variant="secondary" onClick={() => commit(askClarification(session))}>
              Ask for clarification
            </Button>
            <Button type="button" variant="ghost" onClick={() => commit(skipQuestion(session), true)}>
              Skip
            </Button>
            {confirmEnd ? (
              <Button type="button" variant="danger" onClick={() => commit(endInterview(session), true)}>
                Confirm end
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={() => setConfirmEnd(true)}>
                End interview
              </Button>
            )}
          </div>
        </form>
      ) : null}
    </div>
  );
}

function toggleSuggestion(draft: string, text: string, multi: boolean): string {
  if (!multi) return text;
  const lines = draft
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const next = lines.includes(text) ? lines.filter((line) => line !== text) : [...lines, text];
  return next.join("\n");
}

function FinishCard({
  title,
  body,
  campaignId,
  onAgain,
}: {
  title: string;
  body: string;
  campaignId: string;
  onAgain: () => void;
}) {
  return (
    <div className="space-y-3 rounded-3xl border border-line bg-card p-4">
      <h2 className="font-serif text-2xl">{title}</h2>
      <p className="text-sm leading-6">{body}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={`/campaigns/${campaignId}/results`} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition duration-200 ease-out hover:bg-accent-dark active:scale-[0.98] motion-reduce:transform-none">
          View results
        </Link>
        <Button type="button" variant="secondary" onClick={onAgain}>
          Start another demonstration
        </Button>
      </div>
    </div>
  );
}

function storageKey(campaignId: string) {
  return `cvp-live-${campaignId}`;
}
