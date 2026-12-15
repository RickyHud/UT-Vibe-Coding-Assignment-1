# Development Plan

**Status:** Phase 3 connects strategy generation to a server-side OpenAI model. Interviews, analysis, Supabase, and deployment are not started.

The Build Brief in [BUILD_BRIEF.md](BUILD_BRIEF.md) is the requirements source.

## Stack

| Choice | Role |
| --- | --- |
| Next.js 16 App Router | Screens and the `/api/strategy` route |
| React 19 and TypeScript | UI and shared types |
| Tailwind CSS 4 | Layout |
| OpenAI SDK, Responses API | Research strategist only |
| Zod | Request checks and structured model output |
| `gpt-6.1-terra` | Default model. Override with `OPENAI_MODEL` |
| `localStorage` key `cvp-demo-v1` | Campaigns and interviews |
| `qrcode` | Share-link QR codes |

`gpt-6.1-terra` is the current cost-sensitive model that replaced `gpt-5-mini`, and it supports the Responses API and structured outputs. Standard price is about $1 per million input tokens and $5 per million output tokens. The call uses low reasoning effort, a 6,000 output-token cap, and `store: false`.

Supabase remains unconnected. `src/lib/integrations.ts` records the later interviewer and analyst roles. They are not called.

## Server boundary

```mermaid
flowchart TD
  founder[Founder browser]
  route["POST /api/strategy"]
  demo[Scripted demonstration]
  strategist[Research strategist]
  openai[OpenAI Responses API]
  store[localStorage]

  founder --> route
  route --> demo
  route --> strategist
  strategist --> openai
  founder --> store
```

The browser sends the description to `/api/strategy`. The route validates it, then either runs the scripted demonstration or the live strategist. The OpenAI client is imported only from server code. `OPENAI_API_KEY` is never given a `NEXT_PUBLIC_` prefix.

Founder text is sent as user data, not as system instructions. The server does not log the description or the key. If the key is missing, the route returns a configuration error and does not invent a strategy. If the model output fails Zod or the research rules, the server retries once with the rule that failed. It does not substitute the scripted generator.

## Schemas

| Schema | Use |
| --- | --- |
| `strategyRequestSchema` | Founder request: prompt, optional audience, preferences, duration, additional context, clarification answers, and the action |
| `strategistDecisionSchema` | Full model decision: clarification or a complete strategy |
| `questionSetSchema` | Regenerated questions only |
| `objectiveSetSchema` | Regenerated objectives, assumptions, and a link for every existing question |
| `singleQuestionSchema` | One regenerated question and its rationale |

Business rules applied after the schema:

- At most 2 clarification rounds. The founder can continue earlier with labeled assumptions.
- Question count follows the duration: 3 at 10 minutes, 3–4 at 15, 4–5 at 20, 5–7 at 30, and 3–7 with no preference.
- Every question links to an objective, and every objective has a question.
- A short leading-question filter rejects prompts such as "Would you buy this".
- Removing an objective relinks its questions to a remaining objective.

## Clarification

The live model asks 1–3 questions only when it cannot tell who the customer is, what situation they are in, or what current behavior to study. Those questions are supposed to be specific to the idea. The scripted demonstration still uses the same three questions for a thin description. After two rounds, or when the founder chooses **Continue with labeled assumptions**, the next request must return a strategy.

## What stays scripted

Participant interviews, suggested replies, follow-ups, sample transcripts, and evidence labels. Live questions receive neutral scripted suggestion buttons so the existing interview screen still runs. Those buttons are labeled as scripted. A question can opt into multiple selections, and a suggestion can carry its own follow-up. Other campaigns stay single-select, and a blank follow-up moves the interview on. Live strategies do not add fictional customer quotes.

## Folder map

```
src/app/api/strategy/route.ts     Request limits and the demo or live branch
src/lib/ai/strategist.ts          OpenAI call, one validation retry, public errors
src/lib/ai/schemas.ts             Model output schemas
src/lib/ai/assess.ts              Research rules
src/lib/ai/instructions.ts        Strategist instructions
src/lib/ai/demo-runner.ts         Explicit scripted mode
src/lib/scenarios.ts              Fictional Phase 2 scenarios
src/components/campaign-editor.tsx
src/components/interview-app.tsx  Still scripted
src/components/results-view.tsx   Still a fixed evidence rule
```

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. See the README for the API key steps.

```bash
npm run typecheck
npm run lint
npm run build
npx tsx scripts/phase3-checks.ts
```

## Phases

1. Documentation. Done.
2. Scripted screens. Done.
3. Live research strategist. Done. This is the current phase.
4. Persisted campaigns with Supabase. Not started.
5. Live interview and analysis. Not started.
6. Public deployment. Not started.
