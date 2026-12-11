# UT Vibe Coding Assignment 1

AI Customer Validation Platform for the University of Texas at Austin Vibe Coding course.

## Purpose

This project helps startup founders run customer validation without arriving with a research plan already written.

A founder describes a business idea, problem, product, or concept in everyday language. The application acts as a customer research strategist: it analyzes the description, asks for missing information, proposes research objectives, and drafts a short interview guide. Participants then take an adaptive interview through a shareable link or QR code. Afterward, the application compares what people actually said with the founder's assumptions.

The founder's idea is treated as an untested hypothesis. A limited set of interviews is evidence, not definitive proof that the idea is valid.

The public repository is a course submission. Demonstration content uses fictional, non-sensitive sample data. It does not include proprietary startup details, private customer information, or course materials that are not meant to be published.

## Course

- **Institution:** University of Texas at Austin
- **Course:** Vibe Coding
- **Assignment:** Assignment 1
- **Development environment:** Cursor

## Approved functionality

Core V1 behavior:

- A large natural-language prompt as the primary Create Campaign input
- Optional research preferences, target audience, and interview duration
- AI analysis that separates founder-provided facts from inferred assumptions
- Clarification questions when important information is missing
- Automatic research objectives the founder can review, edit, remove, add, or regenerate
- A tailored interview guide whose length varies with the idea, the objectives, the audience, and any preferred duration
- A rationale and a linked research objective for each question
- Review & Share, including a shareable interview link and QR code
- Adaptive interviews with follow-up questions, neutral suggested responses, and independent written responses
- Automated analysis that marks each assumption as supported, contradicted, mixed, or insufficient, with citations to participant responses
- A publicly accessible deployed web application for final submission

Question generation prefers the fewest questions that can still produce useful evidence. Questions ask about real experiences, behavior, problems, existing solutions, and purchasing decisions. They do not assume customers want the proposed solution.

Requirements are specified in [docs/BUILD_BRIEF.md](docs/BUILD_BRIEF.md). The technical plan is in [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md). The test strategy is in [docs/TESTING.md](docs/TESTING.md).

## Current development status

**Planning.** Prompt 1A requirements are recorded. The application has not been built.

Completed so far:

- Public GitHub repository
- Build brief, development plan, and testing strategy for AI-generated validation strategy and interviews
- Git ignore rules for a JavaScript and TypeScript web application

Not started:

- Application code
- Dependency installation
- Framework, database, and model selection
- Feature implementation
- Deployment

Implementation waits for the next approved prompt. Work stays inside the Build Brief.

## Public repository safety

This repository is public and shared with course instructors. Do not commit API keys, passwords, authentication tokens, environment secrets, private customer information, or confidential startup information. Local environment files, dependencies, and build artifacts are excluded in `.gitignore`.
