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
- Browser storage for the Phase 2 demonstration
- Planned later: server-side OpenAI calls and Supabase persistence

Phase 2 does not call a live model and does not connect to a database. Strategy generation, the interview, and the insight labels are scripted and labeled as a simulation.

## Run the demonstration

```bash
npm install
npm run dev
```

Open http://localhost:3000.

On Create Campaign, use the example buttons:

- Night-shift meals drafts 7 questions.
- Tool-lending locker drafts 4 questions.
- The vague productivity sentence asks clarification questions before a 5-question guide.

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
- A publicly accessible deployment for final submission (not started)

Question generation prefers fewer questions and asks about real behavior. It does not assume customers want the proposed solution.

Requirements: [docs/BUILD_BRIEF.md](docs/BUILD_BRIEF.md). Architecture and run notes: [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md). Test results: [docs/TESTING.md](docs/TESTING.md).

## Current development status

**Phase 2 complete as a local demo.** The founder, participant, and results screens work in the browser with fictional scenarios.

Not started:

- Live OpenAI API calls
- Supabase authentication and database storage
- Public deployment

## Public repository safety

This repository is public and shared with course instructors. Do not commit API keys, passwords, authentication tokens, environment secrets, private customer information, or confidential startup information. Local environment files, dependencies, and build artifacts are excluded in `.gitignore`.
