"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { DemoBanner } from "@/components/demo-banner";
import { Button, Field, Panel, SourceBadge } from "@/components/ui";
import { blankObjective, blankQuestion, moveItem, withObjectives, withQuestions } from "@/lib/edits";
import { uid } from "@/lib/ids";
import {
  buildStrategy,
  CLARIFICATION_QUESTIONS,
  EXAMPLE_PROMPTS,
  regenerateObjectives,
  regenerateQuestions,
  shouldClarify,
} from "@/lib/scenarios";
import { saveCampaign } from "@/lib/storage";
import { useDemoStore } from "@/lib/use-demo";
import type { Campaign, Strategy } from "@/lib/types";

const STEPS = [
  "Reading the description",
  "Separating founder-provided facts from inferences",
  "Drafting research objectives",
  "Choosing how many questions this idea needs",
];

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function CampaignEditor({ campaignId }: { campaignId: string | null }) {
  const store = useDemoStore();
  const router = useRouter();
  const existing = campaignId ? store.campaigns.find((campaign) => campaign.id === campaignId) : undefined;
  const [prompt, setPrompt] = useState(existing?.prompt ?? "");
  const [audience, setAudience] = useState(existing?.audience ?? "");
  const [preferences, setPreferences] = useState(existing?.preferences ?? "");
  const [duration, setDuration] = useState<number | null>(existing?.durationMinutes ?? null);
  const [answers, setAnswers] = useState(existing?.clarificationAnswers.map((item) => item.answer) ?? ["", "", ""]);
  const [screen, setScreen] = useState<"prompt" | "clarify" | "strategy" | "working">(
    existing?.strategy ? "strategy" : existing?.pendingClarification ? "clarify" : "prompt",
  );
  const [step, setStep] = useState(-1);
  const [note, setNote] = useState("");

  if (campaignId && !existing) {
    return <p>This demonstration campaign is not stored in this browser.</p>;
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
      durationMinutes: duration,
      clarificationAnswers: CLARIFICATION_QUESTIONS.map((question, index) => ({
        question,
        answer: answers[index] ?? "",
      })),
      pendingClarification: false,
      strategy: existing?.strategy ?? null,
      publishedGuide: existing?.publishedGuide ?? null,
      publishedAt: existing?.publishedAt ?? null,
      ...next,
    };
  }

  async function generate() {
    if (!prompt.trim()) return;
    setScreen("working");
    for (let index = 0; index < STEPS.length; index += 1) {
      setStep(index);
      await wait(380);
    }
    const id = existing?.id ?? uid();
    const answered = answers.some((answer) => answer.trim());
    const input = {
      prompt: prompt.trim(),
      audience,
      preferences,
      durationMinutes: duration,
      clarificationAnswers: CLARIFICATION_QUESTIONS.map((question, index) => ({
        question,
        answer: answers[index] ?? "",
      })).filter((item) => item.answer.trim()),
    };
    if (shouldClarify(prompt, answered)) {
      saveCampaign(draftCampaign({ id, pendingClarification: true, strategy: null }));
      setScreen("clarify");
      if (!campaignId) router.push(`/campaigns/${id}/edit`);
      return;
    }
    const nextStrategy = buildStrategy(input);
    saveCampaign(draftCampaign({ id, pendingClarification: false, strategy: nextStrategy, clarificationAnswers: input.clarificationAnswers }));
    setNote(`Scripted strategy ready: ${nextStrategy.questions.length} questions for the ${nextStrategy.scenarioLabel} scenario.`);
    setScreen("strategy");
    if (!campaignId) router.push(`/campaigns/${id}/edit`);
  }

  function finishClarification() {
    if (!existing) return;
    if (answers.some((answer) => !answer.trim())) return;
    const clarificationAnswers = CLARIFICATION_QUESTIONS.map((question, index) => ({
      question,
      answer: answers[index].trim(),
    }));
    const nextStrategy = buildStrategy({
      prompt: prompt.trim(),
      audience,
      preferences,
      durationMinutes: duration,
      clarificationAnswers,
    });
    saveCampaign({
      ...existing,
      prompt: prompt.trim(),
      audience,
      preferences,
      durationMinutes: duration,
      clarificationAnswers,
      pendingClarification: false,
      strategy: nextStrategy,
      updatedAt: new Date().toISOString(),
    });
    setNote(`Scripted strategy ready: ${nextStrategy.questions.length} questions for the ${nextStrategy.scenarioLabel} scenario.`);
    setScreen("strategy");
  }

  function updateStrategy(next: Strategy, message?: string) {
    if (!existing) return;
    saveCampaign({ ...existing, strategy: next, updatedAt: new Date().toISOString() });
    if (message) setNote(message);
  }

  return (
    <div className="space-y-6">
      <DemoBanner />
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent-dark">Create campaign</p>
        <h1 className="mt-1 font-serif text-4xl">Describe the idea</h1>
        <p className="mt-2 max-w-2xl text-muted">
          One prompt is enough. Audience, research preferences, and duration are optional. The strategy below is scripted for this course demo.
        </p>
      </div>

      {screen === "working" ? (
        <Panel>
          <h2 className="font-serif text-2xl">Simulated strategy workflow</h2>
          <ol className="mt-4 space-y-2">
            {STEPS.map((label, index) => (
              <li key={label} className={index <= step ? "text-ink" : "text-muted"}>
                {index < step ? "Done" : index === step ? "Working" : "Waiting"} · {label}
              </li>
            ))}
          </ol>
        </Panel>
      ) : null}

      {screen === "prompt" ? (
        <Panel className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" type="button" onClick={() => setPrompt(EXAMPLE_PROMPTS.nightshift)}>
              Night-shift example · 7 questions
            </Button>
            <Button variant="secondary" type="button" onClick={() => setPrompt(EXAMPLE_PROMPTS.locker)}>
              Tool-locker example · 4 questions
            </Button>
            <Button variant="secondary" type="button" onClick={() => setPrompt(EXAMPLE_PROMPTS.vague)}>
              Vague example · asks for clarification
            </Button>
          </div>
          <Field label="Business idea" hint="Write naturally. Separate fields for problem, customer, and assumptions are not required.">
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={8}
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-base"
              placeholder="Describe the idea, the problem you believe exists, and anything you already assume."
            />
          </Field>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Target audience" hint="Optional">
              <input value={audience} onChange={(event) => setAudience(event.target.value)} className="w-full rounded-2xl border border-line bg-paper px-4 py-3" />
            </Field>
            <Field label="Research preferences" hint="Optional. Mention price or spending to move purchase questions earlier.">
              <input value={preferences} onChange={(event) => setPreferences(event.target.value)} className="w-full rounded-2xl border border-line bg-paper px-4 py-3" />
            </Field>
            <Field label="Interview duration" hint="Optional. A shorter time uses fewer questions.">
              <select
                value={duration ?? ""}
                onChange={(event) => setDuration(event.target.value ? Number(event.target.value) : null)}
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
          <Button type="button" onClick={generate} disabled={!prompt.trim()}>
            Generate validation strategy
          </Button>
        </Panel>
      ) : null}

      {screen === "clarify" ? (
        <Panel className="space-y-4">
          <h2 className="font-serif text-2xl">A few clarifications</h2>
          <p className="text-sm text-muted">
            The scripted strategist needs a person, a current behavior, and a decision before it writes the interview. These questions are not a live model.
          </p>
          {CLARIFICATION_QUESTIONS.map((question, index) => (
            <Field key={question} label={question}>
              <textarea
                value={answers[index]}
                onChange={(event) => {
                  const next = [...answers];
                  next[index] = event.target.value;
                  setAnswers(next);
                }}
                rows={3}
                className="w-full rounded-2xl border border-line bg-paper px-4 py-3"
              />
            </Field>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={finishClarification} disabled={answers.some((answer) => !answer.trim()) || !existing}>
              Continue to scripted strategy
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
          onChange={updateStrategy}
          onRegenerateQuestions={() => {
            if (!existing) return;
            const next = regenerateQuestions(strategy, {
              prompt: existing.prompt,
              audience: existing.audience,
              preferences: existing.preferences,
              durationMinutes: existing.durationMinutes,
              clarificationAnswers: existing.clarificationAnswers,
            });
            updateStrategy(next, "Replaced the guide with another scripted question set. This was not a live model call.");
          }}
          onRegenerateObjectives={() => {
            if (!existing) return;
            const next = regenerateObjectives(strategy, {
              prompt: existing.prompt,
              audience: existing.audience,
              preferences: existing.preferences,
              durationMinutes: existing.durationMinutes,
              clarificationAnswers: existing.clarificationAnswers,
            });
            updateStrategy(next, "Restored the scripted objectives for this scenario.");
          }}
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
  onChange,
  onRegenerateQuestions,
  onRegenerateObjectives,
  onEditPrompt,
}: {
  campaignId: string;
  strategy: Strategy;
  note: string;
  onChange: (strategy: Strategy, message?: string) => void;
  onRegenerateQuestions: () => void;
  onRegenerateObjectives: () => void;
  onEditPrompt: () => void;
}) {
  const uncovered = strategy.objectives.filter(
    (objective) => !strategy.questions.some((question) => question.objectiveKey === objective.key),
  );
  return (
    <div className="space-y-5">
      <Panel className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-accent-dark">Scripted strategy · {strategy.scenarioLabel}</p>
            <h2 className="font-serif text-3xl">{strategy.title}</h2>
          </div>
          <p className="rounded-2xl bg-chip px-4 py-3 text-sm">
            Recommended questions: <strong>{strategy.questions.length}</strong>
            <br />
            Estimated duration: <strong>{strategy.estimatedMinutes} min</strong>
          </p>
        </div>
        <p>{strategy.summary}</p>
        {strategy.fitNote ? <p className="text-sm text-mixed">{strategy.fitNote}</p> : null}
        {note ? <p className="text-sm text-pine">{note}</p> : null}
        <p className="text-sm text-muted">Audience: {strategy.audience}</p>
        <SourceBadge source={strategy.audienceSource} />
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
            <Button variant="secondary" type="button" onClick={onRegenerateObjectives}>
              Regenerate objectives
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => onChange(withObjectives(strategy, [...strategy.objectives, blankObjective()]))}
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
            <Button variant="secondary" type="button" onClick={onRegenerateQuestions}>
              Regenerate questions
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() =>
                onChange(
                  withQuestions(strategy, [
                    ...strategy.questions,
                    blankQuestion(strategy.objectives[0]?.key ?? "custom"),
                  ]),
                )
              }
              disabled={strategy.objectives.length === 0}
            >
              Add question
            </Button>
          </div>
        </div>
        {strategy.questions.map((question, index) => (
          <article key={question.id} className="space-y-3 rounded-2xl border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">Question {index + 1}</p>
              <div className="flex gap-2">
                <Button variant="ghost" type="button" disabled={index === 0} onClick={() => onChange(withQuestions(strategy, moveItem(strategy.questions, index, -1)))}>
                  Move up
                </Button>
                <Button variant="ghost" type="button" disabled={index === strategy.questions.length - 1} onClick={() => onChange(withQuestions(strategy, moveItem(strategy.questions, index, 1)))}>
                  Move down
                </Button>
                <Button variant="danger" type="button" onClick={() => onChange(withQuestions(strategy, strategy.questions.filter((item) => item.id !== question.id)))}>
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
