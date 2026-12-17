# UT Vibe Coding Assignment 1

AI Customer Validation Platform for the University of Texas at Austin Vibe Coding course.

## Purpose

This project helps startup founders run customer validation without arriving with a research plan already written.

A founder describes a business idea in everyday language. The application acts as a customer research strategist: it analyzes the description, asks for missing information, proposes research objectives, and drafts an interview guide. Participants then take an adaptive interview through a shareable link or QR code. Afterward, the application compares what people said with the founder's assumptions.

The founder's idea is an untested hypothesis. A limited set of interviews is evidence, not proof that the idea is valid.

The public repository is a course submission. Demonstration content uses fictional, non-sensitive sample data.

## Course

- **Institution:** University of Texas at Austin
- **Course:** Vibe Coding
- **Assignment:** Assignment 1
- **Development environment:** Cursor

## Stack

- Next.js 16, React 19, TypeScript, and Tailwind CSS
- OpenAI Responses API on the server for the research strategist, using structured outputs and Zod
- Default model `gpt-6.1-terra`, overridable with `OPENAI_MODEL`
- Browser storage for campaigns and interviews
- Supabase is planned and not connected

The participant interview and the results labels are still scripted. A failed live strategy request is not replaced with a scripted strategy. Sample output is used only when no API key is configured, or when you choose the sample source on Create Campaign.

## Run the demonstration

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The public demonstration is https://rickyhud.github.io/UT-Vibe-Coding-Assignment-1/. It does not call a model. Open **Demonstration: Night-shift hospital meals**, or go straight to the interview: https://rickyhud.github.io/UT-Vibe-Coding-Assignment-1/i/11111111-1111-4111-8111-111111111111/

The homepage asks for a business idea. With `OPENAI_API_KEY`, the button calls the live research strategist. Without a key, it does not invent questions: it opens the built-in demonstration, **Demonstration: Night-shift hospital meals**. That campaign is already published. Review or edit the questions, copy the interview link or QR code, and complete the interview at `/i/11111111-1111-4111-8111-111111111111`. Answers and results stay in the browser that completed the interview.

Create Campaign, at `/campaigns/new`, still offers the older sample scenarios:

- Night-shift meals drafts 7 questions.
- Tool-lending locker drafts 4 questions.
- A 10-minute preference shortens the night-shift guide to 3 questions.
- The vague productivity sentence asks three predetermined clarification questions.

### API key

OpenAI API usage is billed separately from a ChatGPT subscription. Add a payment method or credits in the OpenAI platform before generating a live strategy. One strategy is usually about one or two cents on `gpt-6.1-terra`, and a response that fails validation is retried once. Do not paste the key into chat, GitHub, or these docs.

1. Create an API key in the OpenAI platform.
2. Copy `.env.example` to `.env.local` in the project root.
3. Set `OPENAI_API_KEY` to that key. Leave `OPENAI_MODEL=gpt-6.1-terra` unless you want a different model id.
4. Stop the dev server and start it again with `npm run dev`. Next.js reads `.env.local` at startup.
5. Open Create Campaign. The live option should name the model, and a fictional idea should return a strategy or idea-specific clarification questions.
6. Watch spend in the OpenAI usage dashboard. The app stores responses with `store: false` and limits live calls to 12 per 10 minutes in this process.

Checks:

```bash
npm run typecheck
npm run lint
npm run build
```

## Approved functionality

Core V1 behavior, with Phase 2 status:

- A large natural-language prompt as the primary Create Campaign input
- Optional research preferences, target audience, and interview duration
- Analysis that separates founder-provided facts from inferred assumptions
- Clarification questions when important information is missing
- Research objectives the founder can review, edit, remove, add, or regenerate
- A tailored interview guide whose length varies by scenario and duration
- A rationale and a linked research objective for each question
- Review & Share, including a shareable interview link and QR code
- Adaptive interviews with follow-up questions, neutral suggested responses, and independent written responses
- Analysis that marks each assumption as supported, contradicted, mixed, or insufficient
- A built-in published demonstration so a fresh browser can open the interview, share link, and results without a model or an account

Question generation prefers fewer questions and asks about real behavior. It does not assume customers want the proposed solution.

Requirements: [docs/BUILD_BRIEF.md](docs/BUILD_BRIEF.md). Architecture and run notes: [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md). Test results: [docs/TESTING.md](docs/TESTING.md).

## Current development status

**The homepage is the founder start.** Campaigns stay in the browser. Create Campaign can still call OpenAI on the server when a key is configured.

Still scripted or not started:

- Participant interviews, suggested replies, and follow-up lines
- Evidence classifications and insight summaries
- Authentication and a shared database. Responses are private only because they stay in one browser. They are not behind a login and do not sync to another device.
- Live question generation on the public site. Ollama can run on a laptop, and OpenAI needs a billed key. Neither is available to visitors. Use the demonstration campaign.

## Public repository safety

This repository is public and shared with course instructors. Do not commit API keys, passwords, authentication tokens, environment secrets, private customer information, or confidential startup information. Local environment files, dependencies, and build artifacts are excluded in `.gitignore`.
