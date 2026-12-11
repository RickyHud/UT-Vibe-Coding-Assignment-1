# Development Plan

**Status:** Phase 2 is implemented as a local demonstration. Live OpenAI calls, Supabase, and deployment are not started.

The Build Brief in [BUILD_BRIEF.md](BUILD_BRIEF.md) is the requirements source.

## Stack

| Choice | Role |
| --- | --- |
| Next.js 16 App Router | Routes, server shell, and client screens |
| React 19 | UI |
| TypeScript | Types for campaigns, guides, and interviews |
| Tailwind CSS 4 | Layout and visual styling |
| `qrcode` | SVG QR codes for the share link |

Supabase and the OpenAI API are planned, not connected. `src/lib/integrations.ts` records the server environment variable names. `.env.example` lists them empty. Phase 2 does not import either SDK and does not send prompts to a model.

## How the demonstration is structured

```mermaid
flowchart TD
  founder[Founder browser]
  participant[Participant browser]
  screens[Next.js screens]
  script[Scripted strategist interviewer and analyst]
  store[localStorage]

  founder --> screens
  participant --> screens
  screens --> script
  script --> store
```

The browser never receives an API key. Campaigns, guides, and transcripts stay in `localStorage` under `cvp-demo-v1`. Clearing site data or using another browser starts empty.

| Module | Phase 2 behavior |
| --- | --- |
| Create Campaign | Large prompt, optional audience, research preferences, and duration. A visible simulated workflow. Clarification when the description is thin. Editable objectives and questions. |
| Scripted strategist | Two fictional scenarios plus a focus-booth path and a custom template. Question count changes with the scenario and with a shorter duration. Facts and inferences are labeled. Output is marked simulated. |
| Review & Share | Shows the guide, publishes it, copies a local interview link, and renders a QR code. |
| Interview | Scripted chat: suggestions, custom text, clarification, one follow-up, skip, and end. |
| Results | Counts, transcripts, and a fixed evidence rule: supports, contradicts, mixed, or insufficient. Scripted samples are labeled separately from browser interviews. |
| Future server boundary | OpenAI and Supabase stay behind the server when a later phase adds them. |

## Folder structure

```
src/app/(founder)/          Dashboard, create, edit, review, results
src/app/i/[id]/             Participant interview
src/components/             Screen components
src/lib/scenarios.ts        Fictional scenarios and strategy generation
src/lib/interview.ts        Scripted interview transitions
src/lib/insights.ts         Evidence labels and sample transcripts
src/lib/storage.ts          Browser storage
src/lib/integrations.ts     Notes for later OpenAI and Supabase use
```

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Other checks:

```bash
npm run typecheck
npm run lint
npm run build
```

Try the three example buttons on Create Campaign. The night-shift example drafts 7 questions. The tool-locker example drafts 4. The vague example asks clarification questions first. Choosing a 10-minute duration shortens a longer guide.

## Phases

1. **Documentation.** Done.
2. **Application foundation and scripted UI.** Done. This is the current phase.
3. **Live research strategist.** Replace the scripted generator with a server-side model call. Keep the same screens and the fact-versus-inference labels.
4. **Persisted campaigns.** Replace `localStorage` with Supabase. Add authentication only if a later prompt requires it.
5. **Live interview and analysis.** Replace the scripted interviewer and evidence rule with server-side model calls that still cite participant responses.
6. **Public deployment.** Host the app for the course submission, still using fictional demo content.

Do not treat a small set of interviews as proof that an idea is valid.
