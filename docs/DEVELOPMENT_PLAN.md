# Development Plan

**Status:** Planning only. This plan incorporates the Prompt 1A customer-validation strategy. Application code, dependency installation, and deployment have not started. Wait for Prompt 2 before building.

The Build Brief in [BUILD_BRIEF.md](BUILD_BRIEF.md) is the requirements source. This plan describes how that product will be structured and in what order it should be built. It does not authorize implementation yet.

## Technical architecture

The application is a JavaScript or TypeScript web app with a server boundary in front of the AI provider and the database. The specific framework, host, model, and database remain open until a later prompt selects them. The boundaries below are the architecture this requirements change requires.

```mermaid
flowchart TD
  founder[Founder browser]
  participant[Participant browser]
  campaign[Campaign service]
  strategist[AI research strategist]
  interview[Interview orchestrator]
  analyst[AI research analyst]
  store[Campaign and transcript store]
  share[Share link and QR]

  founder --> campaign
  campaign --> strategist
  strategist --> store
  founder --> share
  participant --> interview
  share --> interview
  interview --> store
  store --> analyst
  analyst --> founder
```

### Modules

| Module | Responsibility |
| --- | --- |
| Create Campaign UI | Large prompt, optional research preferences, target audience, and duration. Clarification questions. Editable objectives and questions. |
| AI research strategist | Analyze the prompt, separate founder-provided facts from inferred assumptions, ask for missing information, generate objectives, and generate a variable-length interview guide. |
| Review & Share UI | Show the approved strategy, publish it, and present the participant link and QR code. |
| Interview orchestrator | Run the guide adaptively: follow up, skip covered ground, offer neutral suggestions, accept written answers, honor time limits, and stop when evidence is sufficient or the participant stops. |
| AI research analyst | Classify each assumption as supported, contradicted, mixed, or insufficient, and attach the participant responses used. |
| Persistence | Store the prompt, analysis labels, clarification answers, objectives, ordered questions, published guide, sessions, and cited findings. |
| Secrets and privacy | Read provider credentials only on the server from uncommitted environment variables. Public pages and the Git repository never receive them. |

The strategist, orchestrator, and analyst are separate server-side responsibilities. The browser sends founder and participant text to the application server. It does not call the model provider directly.

### Records the product must keep

These are conceptual records, not a final schema:

- Campaign: prompt, optional preferences, audience, duration preference, status
- Analysis: problem, solution, customers, assumptions, gaps, pain points, alternatives, uncertainties, and demand questions, each marked founder-provided or AI-inferred
- Clarification exchange, stored before the final strategy exists
- Research objectives, including founder edits
- Interview questions: order, text, rationale, linked objective, recommended count, estimated duration
- Published guide snapshot used by a participant who has already started
- Interview session: transcript, suggestions accepted or expanded, stop reason, which objectives received evidence
- Findings: assumption, classification, and citations to actual responses

A session stores evidence gathered toward objectives. It does not store a boolean that the business idea is validated.

### Publishing boundary

Review & Share publishes the founder-approved guide. Create Campaign remains the editing surface. Saving a new guide does not rewrite a conversation that is already in progress. New participants receive the latest published guide.

Share links identify a campaign. They do not embed provider credentials or the full response history of other participants.

## Proposed build order

These phases are the intended sequence. None of them is started.

1. **Documentation.** Record the strategy-generation requirements, architecture, and tests. This phase is the current one.
2. **Application shell and campaign storage.** Founder can create a campaign from the prompt and optional controls, and the server can save it. No model calls yet beyond a seam where the strategist will plug in.
3. **Research strategist.** Analysis, fact-versus-inference labels, clarification gate, objective generation, and variable question generation with rationale and objective links.
4. **Founder editing and publish.** Edit, add, remove, reorder, and regenerate objectives and questions. Review & Share issues a link and QR code for the approved guide.
5. **Adaptive interview.** Participant flow follows the guide, asks follow-ups, skips answered objectives, offers neutral suggestions and custom responses, and enforces time and stop rules.
6. **Research analysis.** Classify assumptions from cited responses and present limits of the sample.
7. **Public deployment and fictional demo.** Deploy the web app and seed only fictional campaign data.

Each implementation phase should be reviewable on its own. Later prompts can change this order before coding begins.

## Working constraints

- Build only approved brief scope.
- Keep modules replaceable: UI, strategist, interview orchestration, analysis, and storage do not collapse into one prompt call.
- Keep AI and database access on the server.
- Design Create Campaign, Review & Share, the interview, and the analysis so they work on a phone.
- Cover the strategy rules with automated tests where the rule can be asserted without a live model, and with scripted manual checks where judgment of question quality matters.
- Use fictional data in anything pushed or deployed publicly.
- Do not install dependencies or add application code until a later prompt says to start.

## Explicitly deferred

- Framework, hosting provider, database product, and model choice
- Visual design system
- Account system and multi-founder collaboration, unless a later prompt adds them
- Treating interview volume as statistical proof of demand
