"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { DemoBanner } from "@/components/demo-banner";
import { Button, Field, Panel, SourceBadge } from "@/components/ui";
import type { StrategyRequest } from "@/lib/ai/contract";
import { blankObjective, blankQuestion, moveItem, withObjectives, withQuestions } from "@/lib/edits";
import { uid } from "@/lib/ids";
import { CLARIFICATION_QUESTIONS, EXAMPLE_PROMPTS } from "@/lib/scenarios";
import { saveCampaign } from "@/lib/storage";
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

  const liveLabel = modelName ? `Live AI research strategist (${modelName})` : "Live AI research strategist";

  return (
    <div className="space-y-6">
      <DemoBanner>
        {mode === "demo"
          ? "Scripted demonstration selected. This strategy is not a live model response."
          : "Live research strategy uses the server-side model. The participant interview and the results labels stay scripted. A failed live request is not replaced with a scripted strategy."}
      </DemoBanner>
      {error ? <p className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950">{error}</p> : null}
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-dark">Create campaign</p>
        <h1 className="mt-1 font-serif text-4xl">Describe the idea</h1>
        <p className="mt-2 max-w-2xl text-muted">
          One description is enough. You do not need to list objectives, assumptions, or questions. Audience, preferences, duration, and extra context are optional.
        </p>
      </div>

      {screen === "working" ? (
        <Panel>
          <h2 className="font-serif text-2xl">{mode === "demo" ? "Scripted strategy workflow" : "Research strategist"}</h2>
          <p className="mt-3 text-sm">
            {mode === "demo"
              ? "Building a labeled demonstration strategy in this browser."
              : `Waiting for ${liveLabel}. This is a real request, and it can take a few seconds.`}
          </p>
        </Panel>
      ) : null}

      {screen === "prompt" ? (
        <Panel className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Strategy source</legend>
            <label className="flex items-start gap-2 text-sm">
              <input type="radio" name="mode" checked={mode === "live"} onChange={() => setMode("live")} />
              <span>{liveLabel}. Question count and objectives come from the model.</span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="radio" name="mode" checked={mode === "demo"} onChange={() => setMode("demo")} />
              <span>Scripted demonstration. Uses the fictional Phase 2 scenarios and does not call a model.</span>
            </label>
          </fieldset>
          {mode === "live" && configured === false ? (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-950">
              OPENAI_API_KEY is not set on the server. Add it to .env.local and restart `npm run dev`. Generating now will stop with a configuration message instead of inventing a strategy. The scripted demonstration still works.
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
          <Field label="Business idea" hint="Write naturally. Separate fields for problem, customer, and assumptions are not required.">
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
            <Field label="Interview duration" hint="Optional. A shorter time asks for fewer questions.">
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
          <Field label="Additional context" hint="Optional. Constraints, a location, or a decision you are trying to make.">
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
          <p className="text-sm text-muted">
            {mode === "demo"
              ? "The scripted strategist asks the same three questions whenever a sample description is thin."
              : "The research strategist asked these because the description was missing something specific. This is round " +
                String(existing?.clarificationRound ?? 1) +
                " of 2. After two rounds you can continue with labeled assumptions."}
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
              {mode === "demo" ? "Continue to scripted strategy" : "Continue to research strategy"}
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

      {screen === "strategy" && strategy ? (
        <StrategyEditor
          campaignId={existing?.id ?? ""}
          strategy={strategy}
          note={note}
          busy={Boolean(busy)}
          mode={mode}
          onChange={updateStrategy}
          onRegenerateStrategy={() => run("regenerate-strategy")}
          onRegenerateQuestions={() => run("regenerate-questions")}
          onRegenerateObjectives={() => run("regenerate-objectives")}
          onRegenerateQuestion={(questionId) => run("regenerate-question", { questionId })}
          onEditPrompt={() => setScreen("prompt")}
        />
      ) : null}
    </div>
  );
}

function StrategyEditor({
  campaignId,
  strategy,
  note,
  busy,
  mode,
  onChange,
  onRegenerateStrategy,
  onRegenerateQuestions,
  onRegenerateObjectives,
  onRegenerateQuestion,
  onEditPrompt,
}: {
  campaignId: string;
  strategy: Strategy;
  note: string;
  busy: boolean;
  mode: "live" | "demo";
  onChange: (strategy: Strategy, message?: string) => void;
  onRegenerateStrategy: () => void;
  onRegenerateQuestions: () => void;
  onRegenerateObjectives: () => void;
  onRegenerateQuestion: (questionId: string) => void;
  onEditPrompt: () => void;
}) {
  const uncovered = strategy.objectives.filter(
    (objective) => !strategy.questions.some((question) => question.objectiveKey === objective.key),
  );
  const sourceLabel = strategy.simulated
    ? `Scripted demonstration · ${strategy.scenarioLabel}`
    : `Live AI strategy${strategy.model ? ` · ${strategy.model}` : ""}`;
  return (
    <div className="space-y-5">
      <Panel className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-accent-dark">{sourceLabel}</p>
            <h2 className="font-serif text-3xl">{strategy.title}</h2>
          </div>
          <p className="rounded-2xl bg-chip px-4 py-3 text-sm">
            Recommended questions: <strong>{strategy.questions.length}</strong>
            <br />
            Estimated duration: <strong>{strategy.estimatedMinutes} min</strong>
          </p>
        </div>
        <p>{strategy.summary}</p>
        <p className="text-sm text-muted">
          Founder-provided means the founder wrote it. It is not customer evidence. AI-inferred means the strategist added it.
          Suggested replies in the participant interview are still scripted.
        </p>
        {strategy.fitNote ? <p className="text-sm text-mixed">{strategy.fitNote}</p> : null}
        {note ? <p className="text-sm text-pine">{note}</p> : null}
        <p className="text-sm text-muted">Audience: {strategy.audience}</p>
        <SourceBadge source={strategy.audienceSource} />
        <Button variant="secondary" type="button" onClick={onRegenerateStrategy} disabled={busy}>
          {mode === "demo" ? "Regenerate scripted strategy" : "Regenerate full strategy"}
        </Button>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <LabeledBlock title="Problem" text={strategy.problem.text} source={strategy.problem.source} />
        <LabeledBlock title="Proposed solution" text={strategy.solution.text} source={strategy.solution.source} />
        <LabeledBlock title="Potential customers" text={strategy.customers.text} source={strategy.customers.source} />
        <ListBlock title="Assumptions to test" items={strategy.assumptions.map((item) => ({ ...item }))} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <ListBlock title="Pain points to investigate" items={strategy.pains} />
        <ListBlock title="Existing alternatives" items={strategy.alternatives} />
        <ListBlock title="Uncertainties" items={strategy.uncertainties} />
      </div>

      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-2xl">Research objectives</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" type="button" onClick={onRegenerateObjectives} disabled={busy}>
              Regenerate objectives
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => onChange(withObjectives(strategy, [...strategy.objectives, blankObjective()]))}
              disabled={busy}
            >
              Add objective
            </Button>
          </div>
        </div>
        {strategy.objectives.map((objective) => (
          <div key={objective.id} className="space-y-2 rounded-2xl border border-line p-3">
            <textarea
              value={objective.text}
              rows={2}
              onChange={(event) =>
                onChange(
                  withObjectives(
                    strategy,
                    strategy.objectives.map((item) =>
                      item.id === objective.id ? { ...item, text: event.target.value } : item,
                    ),
                  ),
                )
              }
              className="w-full rounded-xl border border-line bg-paper px-3 py-2"
            />
            <Button
              variant="danger"
              type="button"
              disabled={busy}
              onClick={() =>
                onChange(withObjectives(strategy, strategy.objectives.filter((item) => item.id !== objective.id)))
              }
            >
              Remove objective
            </Button>
          </div>
        ))}
        {uncovered.length > 0 ? (
          <p className="text-sm text-mixed">
            These objectives have no question yet: {uncovered.map((objective) => objective.text).join(" ")}
          </p>
        ) : null}
      </Panel>

      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-2xl">Interview guide</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" type="button" onClick={onRegenerateQuestions} disabled={busy}>
              Regenerate questions
            </Button>
            <Button
              variant="secondary"
              type="button"
              disabled={busy || strategy.objectives.length === 0}
              onClick={() =>
                onChange(
                  withQuestions(strategy, [
                    ...strategy.questions,
                    blankQuestion(strategy.objectives[0]?.key ?? "custom"),
                  ]),
                )
              }
            >
              Add question
            </Button>
          </div>
        </div>
        {strategy.questions.map((question, index) => (
          <article key={question.id} className="space-y-3 rounded-2xl border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">Question {index + 1}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" type="button" disabled={busy || index === 0} onClick={() => onChange(withQuestions(strategy, moveItem(strategy.questions, index, -1)))}>
                  Move up
                </Button>
                <Button
                  variant="ghost"
                  type="button"
                  disabled={busy || index === strategy.questions.length - 1}
                  onClick={() => onChange(withQuestions(strategy, moveItem(strategy.questions, index, 1)))}
                >
                  Move down
                </Button>
                <Button variant="secondary" type="button" disabled={busy} onClick={() => onRegenerateQuestion(question.id)}>
                  Regenerate
                </Button>
                <Button
                  variant="danger"
                  type="button"
                  disabled={busy}
                  onClick={() => onChange(withQuestions(strategy, strategy.questions.filter((item) => item.id !== question.id)))}
                >
                  Remove
                </Button>
              </div>
            </div>
            <textarea
              value={question.text}
              rows={3}
              onChange={(event) =>
                onChange(
                  withQuestions(
                    strategy,
                    strategy.questions.map((item) =>
                      item.id === question.id ? { ...item, text: event.target.value } : item,
                    ),
                  ),
                )
              }
              className="w-full rounded-xl border border-line bg-paper px-3 py-2"
            />
            <Field label="Why this question">
              <textarea
                value={question.rationale}
                rows={2}
                onChange={(event) =>
                  onChange(
                    withQuestions(
                      strategy,
                      strategy.questions.map((item) =>
                        item.id === question.id ? { ...item, rationale: event.target.value } : item,
                      ),
                    ),
                  )
                }
                className="w-full rounded-xl border border-line bg-paper px-3 py-2"
              />
            </Field>
            <Field label="Linked research objective">
              <select
                value={question.objectiveKey}
                onChange={(event) =>
                  onChange(
                    withQuestions(
                      strategy,
                      strategy.questions.map((item) =>
                        item.id === question.id ? { ...item, objectiveKey: event.target.value } : item,
                      ),
                    ),
                  )
                }
                className="w-full rounded-xl border border-line bg-paper px-3 py-2"
              >
                {strategy.objectives.map((objective) => (
                  <option key={objective.id} value={objective.key}>
                    {objective.text}
                  </option>
                ))}
              </select>
            </Field>
          </article>
        ))}
      </Panel>

      <div className="flex flex-wrap gap-3">
        <Link
          href={strategy.questions.length ? `/campaigns/${campaignId}/review` : "#"}
          aria-disabled={strategy.questions.length === 0}
          className={`rounded-full px-5 py-3 text-sm font-semibold text-white ${strategy.questions.length ? "bg-accent" : "pointer-events-none bg-stone-400"}`}
        >
          Continue to Review & Share
        </Link>
        <Button variant="ghost" type="button" onClick={onEditPrompt}>
          Edit description
        </Button>
      </div>
    </div>
  );
}

function LabeledBlock({ title, text, source }: { title: string; text: string; source: "founder" | "inferred" }) {
  return (
    <Panel>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        <SourceBadge source={source} />
      </div>
      <p className="text-sm leading-6">{text}</p>
    </Panel>
  );
}

function ListBlock({
  title,
  items,
}: {
  title: string;
  items: { id: string; text: string; source: "founder" | "inferred" }[];
}) {
  return (
    <Panel>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="text-sm leading-6">
            <SourceBadge source={item.source} />
            <span className="mt-1 block">{item.text}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
