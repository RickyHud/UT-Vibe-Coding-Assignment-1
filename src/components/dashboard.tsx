"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { uid } from "@/lib/ids";
import { PUBLIC_DEMO_ID } from "@/lib/scenarios";
import { saveCampaign } from "@/lib/storage";
import { postStrategy, strategyStatus } from "@/lib/strategy-api";
import { useDemoStore } from "@/lib/use-demo";
import type { Campaign } from "@/lib/types";

const PLACEHOLDER =
  "Tell us about your business idea, target customers, and what you want to learn from your customer validation interviews...";

export function Dashboard() {
  const store = useDemoStore();
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const previous = [...store.campaigns].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  useEffect(() => {
    let cancel = false;
    strategyStatus()
      .then((status) => {
        if (!cancel) setConfigured(status.configured);
      })
      .catch(() => {
        if (!cancel) setConfigured(false);
      });
    return () => {
      cancel = true;
    };
  }, []);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    let live = configured;
    if (live === null) {
      live = await strategyStatus()
        .then((status) => status.configured)
        .catch(() => false);
      setConfigured(live);
    }
    if (!live) {
      router.push(`/campaigns/${PUBLIC_DEMO_ID}/edit`);
      return;
    }
    const text = prompt.trim();
    if (!text) return;
    setBusy(true);
    setError("");
    const mode = "live" as const;
    try {
      const result = await postStrategy({
        clientRequestId: uid(),
        mode,
        action: "generate",
        prompt: text,
        audience: "",
        preferences: "",
        additionalContext: "",
        durationMinutes: null,
        questionCount: 10,
        clarificationAnswers: [],
        clarificationRound: 0,
        proceedAnyway: false,
        questionId: null,
        snapshot: null,
      });
      const now = new Date().toISOString();
      const id = uid();
      const campaign: Campaign = {
        id,
        createdAt: now,
        updatedAt: now,
        status: "draft",
        prompt: text,
        audience: "",
        preferences: "",
        additionalContext: "",
        durationMinutes: null,
        generationMode: mode,
        clarificationRound: result.result === "clarification" ? result.round : 0,
        pendingQuestions: result.result === "clarification" ? result.questions : [],
        clarificationAnswers: [],
        pendingClarification: result.result === "clarification",
        strategy: result.result === "strategy" ? result.strategy : null,
        publishedGuide: null,
        publishedAt: null,
      };
      saveCampaign(campaign);
      router.push(`/campaigns/${id}/edit`);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      setError(
        message.includes("OPENAI_API_KEY")
          ? "Question generation is not connected yet. Nothing was saved."
          : message || "The questions could not be generated. Nothing was saved.",
      );
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4">
      <nav className="flex justify-end py-4">
        <a href="#previous" className="text-sm font-semibold text-muted hover:text-ink">
          Previous interviews
        </a>
      </nav>

      <div className="flex flex-1 flex-col justify-center pb-10">
        <header className="mx-auto w-full max-w-2xl text-center">
          <h1 className="text-balance font-serif text-4xl tracking-tight sm:text-5xl">Customer Validation Tool</h1>
          <p className="mt-3 text-lg text-ink">Better customer insights. Less manual work.</p>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted sm:text-base sm:leading-7">
            I built this tool after experiencing how time-consuming customer validation can be when developing a startup,
            especially repeatedly asking questions and manually recording responses.
          </p>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted sm:text-base sm:leading-7">
            Simply describe your business idea, target customers, and what you want to learn. Our AI generates personalized
            customer validation questions that you can review, edit, and share through a link or QR code.
          </p>
        </header>

        <form onSubmit={generate} className="mx-auto mt-8 w-full max-w-2xl">
          <label htmlFor="idea" className="sr-only">
            Business idea
          </label>
          <div className="rounded-3xl border border-line bg-card p-3 shadow-sm sm:p-4">
            <textarea
              id="idea"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              maxLength={4000}
              rows={6}
              placeholder={PLACEHOLDER}
              disabled={busy}
              className="min-h-36 w-full resize-none bg-transparent text-base leading-7 outline-none placeholder:text-muted/80 disabled:opacity-60"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="submit"
                disabled={busy || (configured !== false && prompt.trim().length === 0)}
                className="w-full rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white transition duration-200 ease-out hover:bg-accent-dark active:scale-[0.98] motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {configured === false
                  ? "Open demonstration interview"
                  : busy
                    ? "Writing questions…"
                    : "Generate Customer Validation Questions"}
              </button>
            </div>
          </div>
          {configured === false ? (
            <p className="mt-3 text-center text-sm text-muted">
              Live question generation is not available on this public copy. Use the demonstration interview.
            </p>
          ) : null}
          {busy ? (
            <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted" role="status">
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
              Writing questions…
            </p>
          ) : null}
          {error ? <p className="mt-3 text-sm text-contradict">{error}</p> : null}
        </form>
      </div>

      <section id="previous" className="mx-auto w-full max-w-2xl scroll-mt-6 pb-10">
        <h2 className="text-sm font-semibold text-muted">Previous interviews</h2>
        {previous.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No previous interviews yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {previous.map((campaign) => (
              <li key={campaign.id} className="flex items-center justify-between gap-4 py-3.5">
                <p className="min-w-0 truncate text-sm font-semibold">
                  {campaign.strategy?.title ?? "Untitled interview"}
                </p>
                <span className="flex shrink-0 gap-4 text-sm font-semibold">
                  <Link href={`/campaigns/${campaign.id}/edit`} className="text-ink hover:text-accent-dark">
                    Interview
                  </Link>
                  <Link href={`/campaigns/${campaign.id}/results`} className="text-accent-dark hover:text-ink">
                    Results
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
