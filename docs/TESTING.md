# Testing

**Status:** Test strategy updated for Prompt 1A. No application exists yet, so no tests have been run. Issues, fixes, and results will be recorded here once implementation starts.

The requirements under test are in [BUILD_BRIEF.md](BUILD_BRIEF.md).

## What must be tested

### Create Campaign

- A founder can create a campaign from one natural-language prompt without filling separate required fields for problem, solution, customer, assumption, or learning goal.
- Optional research preferences, target audience, and interview duration can be set or left empty.
- Empty optional controls still allow strategy generation.
- The saved campaign retains the prompt text and any optional controls exactly as entered.
- A vague or incomplete prompt produces clarification questions, and the final objectives and interview questions are not generated until the founder answers them.
- A prompt that already contains the needed detail can proceed without unnecessary clarification.
- The analysis labels founder-provided facts and AI-inferred assumptions separately.
- The founder can edit, remove, add, and regenerate objectives, and the question guide stays consistent with the objectives that remain.
- The founder can edit, add, remove, reorder, and regenerate questions.
- Each question shows a rationale and one associated research objective.
- Two campaigns with different complexity, objective counts, or duration preferences can receive different question counts.
- Generated questions stay within the preferred duration when one was provided.
- The recommended count is small enough to limit fatigue and still covers the important objectives.
- Question text does not assume the product is wanted, and it favors real behavior, problems, existing alternatives, and purchasing decisions over generic, repetitive, hypothetical, or leading prompts.

### Review & Share

- The screen shows the idea summary, target audience, assumptions, objectives, question count, estimated duration, and the ordered guide with rationale and objective links.
- The founder can return to Create Campaign and change the guide before publishing.
- Publishing produces a working share link and a QR code that opens the same participant interview.
- A participant who already started keeps the guide from when they started. A later edit does not rewrite that session.
- The link and QR code do not expose API keys or other participants' responses.

### Adaptive interview

- The interviewer can ask a follow-up that depends on the previous answer.
- It does not ask a guide question again after that topic has been answered sufficiently.
- It spends remaining time on objectives that still lack evidence.
- Suggested responses are neutral. The participant can submit their own words instead, and can expand a suggestion.
- The participant can ask what a question means and receive a clarification that does not point them at a desired answer.
- The interview stops when the participant chooses to stop.
- The interview also stops when the configured time is reached or when the objectives have enough evidence, whichever comes first.
- The transcript records answers as evidence. It does not record the idea as validated.

### Research analysis

- Each assumption is classified as supported, contradicted, mixed, or insufficient.
- Every classification cites participant responses stored for that campaign.
- An objective that was discussed is still marked insufficient when the answers do not bear on the assumption.
- Mixed answers are not collapsed into support.
- The report states that a limited number of interviews is not definitive validation.
- A campaign with no completed interviews does not show supportive findings.

### Privacy and public demo

- Environment files, provider keys, and local databases are not committed.
- Public pages and sample campaigns use fictional businesses and fictional participants.
- The repository and demo do not name a real startup or include real customer information.

## How tests will be run

Once the application exists:

- Automated tests cover campaign persistence, the clarification gate, objective and question editing, guide snapshots, citation presence, and the rule that evidence is not stored as "idea validated."
- Model output used in automated tests comes from fixtures or a fake strategist, so tests do not require a live provider key and do not spend tokens.
- Manual reviews, on desktop and on a phone-sized viewport, judge whether questions are specific, non-leading, and appropriate in number. Those judgments are written in the results log below.
- Share-link and QR checks are done by opening the published interview in a clean browser session.

## Issue log

No issues yet. Implementation has not started.

| ID | Area | Issue | Fix | Result |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |
