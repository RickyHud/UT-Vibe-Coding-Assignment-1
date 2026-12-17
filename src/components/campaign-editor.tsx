"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button, Field, Panel } from "@/components/ui";
import { buildFictionalSessions } from "@/lib/insights";
import { replaceFictionalSessions, saveCampaign } from "@/lib/storage";
import type { StrategyRequest } from "@/lib/ai/contract";
import { moveItem, withQuestions } from "@/lib/edits";
import { uid } from "@/lib/ids";
import { CLARIFICATION_QUESTIONS, EXAMPLE_PROMPTS } from "@/lib/scenarios";
import { postStrategy, strategyStatus } from "@/lib/strategy-api";
import { useDemoStore } from "@/lib/use-demo";
import type { Campaign, Strategy } from "@/lib/types";

export function CampaignEditor({ campaignId }: { campaignId: string | null }) {
  const store = useDemoStore();
  const router = useRouter();
  const existing = campaignId ? store.campaigns.find((campaign) => campaign.id === campaignId) : undefined;
  const [prompt, setPrompt] = useState(existing?.prompt ?? "");
  const [audience, setAudience] = useState(existing?.audience ?? "");
  const [preferences, setPreferences] = useState(existing?.preferences ?? "");
  const [additionalContext, setAdditionalContext] = useState(existing?.additionalContext ?? "");
  const [duration, setDuration] = useState<10 | 15 | 20 | 30 | null>(
    existing?.durationMinutes === 10 ||
      existing?.durationMinutes === 15 ||
      existing?.durationMinutes === 20 ||
      existing?.durationMinutes === 30
      ? existing.durationMinutes
      : null,
  );
  const [mode, setMode] = useState<"live" | "demo">(existing?.generationMode ?? "live");
  const [pendingQuestions, setPendingQuestions] = useState<string[]>(() => {
    if (existing?.pendingQuestions?.length) return existing.pendingQuestions;
    if (existing?.pendingClarification) return [...CLARIFICATION_QUESTIONS];
    return [];
  });
  const [answers, setAnswers] = useState<string[]>(() => {
    const questions = existing?.pendingQuestions?.length
      ? existing.pendingQuestions
      : existing?.pendingClarification
        ? [...CLARIFICATION_QUESTIONS]
        : [];
    return questions.map(
      (question) => existing?.clarificationAnswers.find((item) => item.question === question)?.answer ?? "",
    );
  });
  const [screen, setScreen] = useState<"prompt" | "clarify" | "strategy" | "working">(
    existing?.strategy ? "strategy" : existing?.pendingClarification ? "clarify" : "prompt",
  );
  const [note, setNote] = useState("");
  const [shared, setShared] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [modelName, setModelName] = useState("");
  const busyRef = useRef(false);

  useEffect(() => {
    let cancel = false;
    strategyStatus()
      .then((status) => {
        if (cancel) return;
        setConfigured(status.configured);
        setModelName(status.model);
      })
      .catch(() => {
        if (!cancel) setConfigured(false);
      });
    return () => {
      cancel = true;
    };
  }, []);

  if (campaignId && !existing) {
    return <p>This campaign is not stored in this browser.</p>;
  }

  const strategy = existing?.strategy ?? null;

  function draftCampaign(next: Partial<Campaign> & Pick<Campaign, "id">): Campaign {
    const now = new Date().toISOString();
    return {
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      status: existing?.status ?? "draft",
      prompt,
      audience,
      preferences,
      additionalContext,
      durationMinutes: duration,
      generationMode: mode,
      clarificationRound: existing?.clarificationRound ?? 0,
      pendingQuestions,
      clarificationAnswers: existing?.clarificationAnswers ?? [],
      pendingClarification: false,
      strategy: existing?.strategy ?? null,
      publishedGuide: existing?.publishedGuide ?? null,
      publishedAt: existing?.publishedAt ?? null,
      ...next,
    };
  }

  function requestBody(action: StrategyRequest["action"], questionId: string | null = null): StrategyRequest {
    const round = existing?.clarificationRound ?? 0;
    return {
      clientRequestId: uid(),
      mode,
      action,
      prompt: prompt.trim(),
      audience: audience.trim(),
      preferences: preferences.trim(),
      additionalContext: additionalContext.trim(),
      durationMinutes: duration,
      questionCount:
        existing?.generationMode === "demo" && existing.strategy?.simulated && existing.strategy.questions.length === 10
          ? 10
          : null,
      clarificationAnswers: pendingQuestions
        .map((question, index) => ({ question, answer: answers[index]?.trim() ?? "" }))
        .filter((item) => item.question.trim()),
      clarificationRound: round > 2 ? 2 : round,
      proceedAnyway: false,
      questionId,
      snapshot: strategy
        ? {
            ...strategy,
            title: strategy.title.slice(0, 160),
            summary: strategy.summary.slice(0, 1500),
            audience: strategy.audience.slice(0, 300),
            scenarioLabel: strategy.scenarioLabel.slice(0, 80),
            model: strategy.model?.slice(0, 64) ?? null,
            fitNote: strategy.fitNote?.slice(0, 800) ?? null,
            objectives: strategy.objectives.slice(0, 8).map((objective) => ({
              ...objective,
              text: objective.text.slice(0, 500),
            })),
            questions: strategy.questions.slice(0, 12).map((question) => ({
              ...question,
              text: question.text.slice(0, 600),
              rationale: question.rationale.slice(0, 800),
              followUp: question.followUp.slice(0, 400),
              clarification: question.clarification.slice(0, 500),
            })),
          }
        : null,
    };
  }

  async function run(action: StrategyRequest["action"], options?: { proceedAnyway?: boolean; questionId?: string }) {
    if (busyRef.current || !prompt.trim()) return;
    const founderWritten = strategy?.questions.some(
      (question) => question.allowMultiple || question.suggestions.some((suggestion) => suggestion.followUp),
    );
    if (strategy && (action === "regenerate-strategy" || founderWritten)) {
      const confirmed = window.confirm(
        action === "generate" || action === "regenerate-strategy"
          ? "Replace the whole strategy? Your edits to this draft will be overwritten."
          : "Replace founder-written questions stored in this browser?",
      );
      if (!confirmed) return;
    }
    busyRef.current = true;
    setBusy(action);
    setError("");
    if (action === "generate" || action === "regenerate-strategy") setScreen("working");
    try {
      const body = requestBody(action, options?.questionId ?? null);
      if (options?.proceedAnyway) body.proceedAnyway = true;
      const result = await postStrategy(body);
      const id = existing?.id ?? uid();
      if (result.result === "clarification") {
        const saved = draftCampaign({
          id,
          pendingClarification: true,
          strategy: action === "regenerate-strategy" ? null : (existing?.strategy ?? null),
          clarificationRound: result.round,
          pendingQuestions: result.questions,
          clarificationAnswers: [],
          generationMode: mode,
        });
        saveCampaign(saved);
        setPendingQuestions(result.questions);
        setAnswers(result.questions.map(() => ""));
        setNote(result.reason);
        setScreen("clarify");
        if (!campaignId) router.push(`/campaigns/${id}/edit`);
        return;
      }
      const clarificationAnswers = body.clarificationAnswers.filter((item) => item.answer);
      saveCampaign(
        draftCampaign({
          id,
          pendingClarification: false,
          strategy: result.strategy,
          clarificationAnswers,
          pendingQuestions,
          generationMode: mode,
        }),
      );
      const source = result.strategy.simulated ? "Scripted demonstration" : `Live research strategist (${result.strategy.model ?? modelName})`;
      setNote(`${source} returned ${result.strategy.questions.length} questions.`);
      setScreen("strategy");
      if (!campaignId) router.push(`/campaigns/${id}/edit`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The research strategist did not respond. Nothing was saved.");
      setScreen(strategy ? "strategy" : pendingQuestions.length ? "clarify" : "prompt");
    } finally {
      busyRef.current = false;
      setBusy("");
    }
  }

  function updateStrategy(next: Strategy, message?: string) {
    if (!existing) return;
    saveCampaign({ ...existing, strategy: next, updatedAt: new Date().toISOString() });
    if (message) setNote(message);
  }

  function approve() {
    if (!existing?.strategy) return;
    const next = {
      ...existing,
      status: "published" as const,
      publishedGuide: existing.strategy.questions,
      publishedAt: existing.publishedAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveCampaign(next);
    replaceFictionalSessions(next.id, buildFictionalSessions(next));
    setShared(true);
  }

  const liveLabel = modelName ? `Live AI research strategist (${modelName})` : "Live AI research strategist";

  if (screen === "strategy" && strategy && existing) {
    return (
      <div className="space-y-4">
        {error ? <p className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950">{error}</p> : null}
        <StrategyEditor
          campaignId={existing.id}
          strategy={strategy}
          busy={Boolean(busy)}
          liveRegen={mode === "live" && configured === true}
          shared={shared || existing.status === "published"}
          onChange={updateStrategy}
          onRegenerateQuestion={(questionId) => run("regenerate-question", { questionId })}
          onApprove={approve}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error ? <p className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950">{error}</p> : null}
      <div>
        <h1 className="font-serif text-4xl tracking-tight">Describe the idea</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Write the idea in plain language. Audience, preferences, and duration are optional.
        </p>
      </div>

      {screen === "working" ? (
        <Panel>
          <h2 className="font-serif text-2xl">Writing questions</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            {mode === "demo" ? "Preparing a sample interview in this browser." : `Waiting for ${liveLabel}.`}
          </p>
        </Panel>
      ) : null}

      {screen === "prompt" ? (
        <Panel className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Source</legend>
            <label className="flex items-start gap-2 text-sm leading-6">
              <input type="radio" name="mode" checked={mode === "live"} onChange={() => setMode("live")} />
              <span>{liveLabel}</span>
            </label>
            <label className="flex items-start gap-2 text-sm leading-6">
              <input type="radio" name="mode" checked={mode === "demo"} onChange={() => setMode("demo")} />
              <span>Sample interview. No model call.</span>
            </label>
          </fieldset>
          {mode === "live" && configured === false ? (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
              No API key is configured. A live request will stop instead of inventing a strategy. The sample interview still works.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" type="button" onClick={() => setPrompt(EXAMPLE_PROMPTS.nightshift)}>
              Night-shift meals example
            </Button>
            <Button variant="secondary" type="button" onClick={() => setPrompt(EXAMPLE_PROMPTS.locker)}>
              Tool-locker example
            </Button>
            <Button variant="secondary" type="button" onClick={() => setPrompt(EXAMPLE_PROMPTS.vague)}>
              Vague example
            </Button>
          </div>
          <Field label="Business idea">
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={8}
              maxLength={4000}
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-base"
              placeholder="Describe the idea, the problem you believe exists, and anything you already assume."
            />
          </Field>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Target audience" hint="Optional">
              <input value={audience} maxLength={300} onChange={(event) => setAudience(event.target.value)} className="w-full rounded-2xl border border-line bg-paper px-4 py-3" />
            </Field>
            <Field label="Research preferences" hint="Optional">
              <input value={preferences} maxLength={500} onChange={(event) => setPreferences(event.target.value)} className="w-full rounded-2xl border border-line bg-paper px-4 py-3" />
            </Field>
            <Field label="Interview duration" hint="Optional">
              <select
                value={duration ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  setDuration(value === "10" || value === "15" || value === "20" || value === "30" ? Number(value) as 10 | 15 | 20 | 30 : null);
                }}
                className="w-full rounded-2xl border border-line bg-paper px-4 py-3"
              >
                <option value="">No preference</option>
                <option value="10">10 minutes</option>
                <option value="15">15 minutes</option>
                <option value="20">20 minutes</option>
                <option value="30">30 minutes</option>
              </select>
            </Field>
          </div>
          <Field label="Additional context" hint="Optional">
            <textarea
              value={additionalContext}
              maxLength={1000}
              onChange={(event) => setAdditionalContext(event.target.value)}
              rows={3}
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3"
            />
          </Field>
          <Button type="button" onClick={() => run("generate")} disabled={!prompt.trim() || Boolean(busy)}>
            {busy ? "Working" : "Generate validation strategy"}
          </Button>
        </Panel>
      ) : null}

      {screen === "clarify" ? (
        <Panel className="space-y-4">
          <h2 className="font-serif text-2xl">A few clarifications</h2>
          <p className="text-sm leading-6 text-muted">
            {mode === "demo"
              ? "A few details are still missing."
              : `Round ${String(existing?.clarificationRound ?? 1)} of 2. You can also continue with the assumptions labeled.`}
          </p>
          {note ? <p className="text-sm">{note}</p> : null}
          {pendingQuestions.map((question, index) => (
            <Field key={question} label={question}>
              <textarea
                value={answers[index] ?? ""}
                onChange={(event) => {
                  const next = [...answers];
                  next[index] = event.target.value;
                  setAnswers(next);
                }}
                rows={3}
                maxLength={800}
                className="w-full rounded-2xl border border-line bg-paper px-4 py-3"
              />
            </Field>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => run("generate")}
              disabled={answers.some((answer) => !answer?.trim()) || !existing || Boolean(busy)}
            >
              Continue
            </Button>
            <Button variant="secondary" type="button" onClick={() => run("generate", { proceedAnyway: true })} disabled={!existing || Boolean(busy)}>
              Continue with labeled assumptions
            </Button>
            <Button variant="ghost" type="button" onClick={() => setScreen("prompt")}>
              Edit the description
            </Button>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

function researchSources(note: string | null): string[] {
  const urls = note?.match(/https?:\/\/[^\s)]+/g) ?? [];
  return [...new Set(urls.map((url) => url.replace(/[.,]+$/, "")))];
}

function StrategyEditor({
  campaignId,
  strategy,
  busy,
  liveRegen,
  shared,
  onChange,
  onRegenerateQuestion,
  onApprove,
}: {
  campaignId: string;
  strategy: Strategy;
  busy: boolean;
  liveRegen: boolean;
  shared: boolean;
  onChange: (strategy: Strategy, message?: string) => void;
  onRegenerateQuestion: (questionId: string) => void;
  onApprove: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = useSyncExternalStore(
    () => () => {},
    () => {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const slash = base ? "/" : "";
      return `${window.location.origin}${base}/i/${campaignId}${slash}`;
    },
    () => "",
  );
  const sources = researchSources(strategy.fitNote);

  function editQuestion(
    questionId: string,
    update: (question: Strategy["questions"][number]) => Strategy["questions"][number],
  ) {
    onChange(
      withQuestions(
        strategy,
        strategy.questions.map((item) => (item.id === questionId ? update(item) : item)),
      ),
    );
  }

  async function copyLink() {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-3">
        {strategy.simulated && strategy.scenarioLabel === "Simulated sample" ? (
          <p className="w-fit rounded-full bg-chip px-2.5 py-1 text-xs font-semibold text-muted">Demo mode</p>
        ) : null}
        <label className="block">
          <span className="sr-only">Interview title</span>
          <textarea
            value={strategy.title}
            rows={strategy.title.length > 28 ? 2 : 1}
            maxLength={160}
            onChange={(event) => onChange({ ...strategy, title: event.target.value })}
            className="w-full resize-none overflow-hidden bg-transparent font-serif text-3xl leading-tight outline-none sm:text-4xl"
          />
        </label>
        <label className="block">
          <span className="sr-only">Public description</span>
          <textarea
            value={strategy.summary}
            rows={3}
            maxLength={900}
            onChange={(event) => onChange({ ...strategy, summary: event.target.value })}
            className="w-full resize-none bg-transparent text-base leading-7 text-muted outline-none"
          />
        </label>
        <p className="text-sm text-muted">About {strategy.estimatedMinutes} minutes</p>
        {sources.length > 0 ? (
          <ul className="space-y-1 text-sm">
            {sources.map((url) => (
              <li key={url}>
                <a href={url} className="break-all text-accent-dark underline" target="_blank" rel="noreferrer">
                  {url}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="space-y-4">
        {strategy.questions.map((question, index) => (
          <article key={question.id} className="space-y-3 rounded-3xl border border-line bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">Question {index + 1}</p>
              <div className="flex gap-1">
                <Button variant="ghost" type="button" disabled={busy || index === 0} onClick={() => onChange(withQuestions(strategy, moveItem(strategy.questions, index, -1)))}>
                  Up
                </Button>
                <Button variant="ghost" type="button" disabled={busy || index === strategy.questions.length - 1} onClick={() => onChange(withQuestions(strategy, moveItem(strategy.questions, index, 1)))}>
                  Down
                </Button>
                {liveRegen ? (
                  <Button variant="ghost" type="button" disabled={busy} onClick={() => onRegenerateQuestion(question.id)}>
                    Regenerate
                  </Button>
                ) : null}
              </div>
            </div>
            <textarea
              value={question.text}
              rows={3}
              onChange={(event) => editQuestion(question.id, (item) => ({ ...item, text: event.target.value }))}
              className="w-full rounded-2xl border border-line bg-paper px-3 py-2 text-base"
            />
            <label className="block">
              <span className="text-sm font-semibold">Why this matters</span>
              <textarea
                value={question.rationale}
                rows={2}
                onChange={(event) => editQuestion(question.id, (item) => ({ ...item, rationale: event.target.value }))}
                className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-2 text-base"
              />
            </label>
            <div className="space-y-2">
              <p className="text-sm font-semibold">Suggested answers</p>
              {question.suggestions.map((suggestion, suggestionIndex) => (
                <div key={`${question.id}-${suggestionIndex}`} className="flex gap-2">
                  <input
                    value={suggestion.text}
                    onChange={(event) =>
                      editQuestion(question.id, (item) => ({
                        ...item,
                        suggestions: item.suggestions.map((choice, choiceIndex) =>
                          choiceIndex === suggestionIndex ? { ...choice, text: event.target.value } : choice,
                        ),
                      }))
                    }
                    className="min-w-0 flex-1 rounded-2xl border border-line bg-paper px-3 py-2 text-base"
                  />
                  <Button
                    variant="ghost"
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      editQuestion(question.id, (item) => ({
                        ...item,
                        suggestions: item.suggestions.filter((_, choiceIndex) => choiceIndex !== suggestionIndex),
                      }))
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                variant="secondary"
                type="button"
                disabled={busy}
                onClick={() =>
                  editQuestion(question.id, (item) => ({
                    ...item,
                    suggestions: [...item.suggestions, { text: "", stance: "neutral" }],
                  }))
                }
              >
                Add answer
              </Button>
            </div>
          </article>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="button" onClick={onApprove} disabled={busy || strategy.questions.length === 0} className="w-full sm:w-auto">
          Approve and Share Interview.
        </Button>
        <Link href={`/i/${campaignId}`} className="text-center text-sm font-semibold text-accent-dark">
          Preview interview
        </Link>
      </div>

      {shared && link ? (
        <Panel className="space-y-4">
          <p className="break-all rounded-2xl bg-paper px-3 py-2 text-sm">{link}</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <Button type="button" variant="secondary" onClick={copyLink} className="w-full sm:w-auto">
              {copied ? "Copied" : "Copy interview link"}
            </Button>
            <QrPreview url={link} />
          </div>
        </Panel>
      ) : null}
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
        width: 180,
        color: { dark: "#1c1915", light: "#fffdf8" },
      });
      if (!cancel) setSvg(markup);
    });
    return () => {
      cancel = true;
    };
  }, [url]);
  return (
    <div className="w-full max-w-[180px] rounded-2xl border border-line bg-card p-2" aria-label="QR code for the interview link">
      {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <p className="text-sm text-muted">Preparing QR code…</p>}
    </div>
  );
}
