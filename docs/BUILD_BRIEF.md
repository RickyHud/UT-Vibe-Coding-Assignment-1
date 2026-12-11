# Build Brief

**Status:** In progress. Prompt 1A requirements are approved and are core V1 behavior. Phase 3 connects strategy generation to a server-side OpenAI model. Interviews, evidence labels, Supabase, and deployment stay simulated or unstarted. Later prompts may extend this brief.

**Course:** University of Texas at Austin, Vibe Coding, Assignment 1

**Product:** AI Customer Validation Platform

This document is the product requirements source for the public course project. Demonstration content uses fictional, non-sensitive sample data. The repository does not include proprietary startup details, private customer information, secrets, or unpublished course materials.

## Product purpose

Help a startup founder learn from potential customers before treating a business idea as valid.

The founder does not need to arrive with research objectives, interview questions, or a predetermined question count. The application asks the founder to describe the idea in natural language, then acts as a customer research strategist: it analyzes the idea, fills gaps by asking clarification questions, proposes what to learn, and drafts a short interview guide. Customers then complete an adaptive interview. Afterward, an AI research analyst compares what participants actually said with the founder's assumptions.

The founder's idea is an untested hypothesis. The product collects and interprets evidence. A small number of interviews is not definitive validation.

## Previously approved capabilities

These remain in scope:

- Conversational customer validation interviews
- Adaptive follow-up questions
- Neutral suggested responses that a participant can accept, edit, or expand
- Independent written responses
- Shareable interview links
- QR codes for the shareable interview
- Automated feedback analysis grounded in participant responses
- A publicly accessible deployed web application for final course submission
- Responsive, mobile-friendly screens
- Server-side handling of AI credentials and stored interview data
- Fictional sample data in the public demo

## V1 core: strategy from a founder prompt

The following are required V1 behavior, not later enhancements:

- A natural-language founder prompt as the primary way to create a campaign
- Automatic research-objective generation
- Intelligent interview-question generation, including choosing how many questions to ask

## Founder input

Creating a campaign starts with one large natural-language prompt. The founder may describe, in whatever order and level of detail they have:

- The business idea
- The problem they believe exists
- The proposed product, service, or solution
- Intended customers, if known
- Assumptions
- What they hope to learn, if known
- Any other relevant context

Those topics are not separate required form fields. A founder can submit a single prose description.

Optional controls may be offered in addition to the prompt:

- Research preferences
- Target audience
- Preferred interview duration

Optional controls refine generation. They are not a substitute for the prompt, and an empty optional control does not block campaign creation.

## AI business idea analysis

Before writing the interview strategy, the AI analyzes the prompt and any clarification answers. It identifies:

- The underlying problem
- The proposed solution
- Potential target customers
- Key business assumptions
- Missing information
- Customer pain points worth investigating
- Existing alternatives worth investigating
- Important uncertainties
- Information needed to evaluate customer demand

Every item is labeled as either a **founder-provided fact** or an **AI-inferred assumption**. The interface shows that distinction. Inferred assumptions are things to test, not facts the product has established.

If information that would materially change the objectives or the interview guide is missing, the AI asks the founder specific clarification questions and waits for answers before it generates the final interview strategy.

## Research objectives

From the analyzed idea, the AI generates the research objectives: what the founder needs to learn from potential customers to make a better business decision.

Objectives are written for a founder who has not run customer research before. They stay tied to decisions and uncertainties, rather than to praise for the idea.

The founder can review, edit, remove, add, or regenerate objectives before the campaign is published.

## Interview questions

The AI generates a tailored question set from the business idea and the current research objectives.

It chooses how many questions to ask. Campaigns do not share one fixed question count. The count takes into account:

- Complexity of the business idea
- Number of research objectives
- Importance of each objective
- Target audience
- How much evidence is needed
- Participant fatigue
- Preferred interview duration, when the founder provided one
- Room for adaptive follow-up during the live interview

The set is the smallest number of questions that can still produce meaningful evidence. Questions are dropped when they are unnecessary, repetitive, generic, hypothetical, or leading.

Questions prioritize actual customer experiences, behaviors, problems, existing solutions, and, where relevant, purchasing decisions. They do not presume that the idea is valuable or that customers want the proposed solution.

Each generated question includes:

- The question text
- Why it is relevant
- The research objective it serves

The founder can review, edit, add, remove, reorder, or regenerate questions before publishing.

The approved list is an interview guide. It is not a script the participant interview must read verbatim from start to finish.

## Validation strategy presented to the founder

Before publishing, the founder sees a structured strategy:

- Summary of the business idea
- Identified target audience
- Key assumptions that require validation, labeled as founder-provided or AI-inferred
- Recommended research objectives
- Recommended number of interview questions
- Estimated interview duration
- Generated interview questions
- Why each question is relevant
- The research objective associated with each question

The founder approves this strategy, including any edits, before the campaign is published.

## Screens

### Create Campaign

Create Campaign is where the strategy is produced and edited.

- The primary control is the large natural-language prompt.
- Research preferences, target audience, and interview duration are optional controls on this screen.
- Submitting the prompt starts analysis.
- When important information is missing, this screen shows the AI's clarification questions and collects the founder's answers before the final strategy is generated.
- The screen then shows founder-provided facts separately from AI-inferred assumptions.
- The founder reviews, edits, removes, adds, or regenerates research objectives here.
- The founder reviews, edits, adds, removes, reorders, or regenerates interview questions here.
- Each question shows its rationale and its linked research objective.
- The screen shows the recommended question count and the estimated interview duration, and both update when the guide changes.
- The founder continues to Review & Share only with a strategy they are ready to approve.

### Review & Share

Review & Share is where the founder confirms the approved strategy and distributes the interview.

- It shows the strategy summary: business idea, target audience, assumptions, objectives, question count, estimated duration, and the ordered interview guide.
- Each question remains visible with its rationale and linked objective.
- The founder can return to Create Campaign to change objectives or questions before publishing.
- Publishing creates a shareable participant link and a QR code that opens the same interview.
- The live interview uses the approved guide. Further edits apply to the guide participants receive after those edits are saved; the product does not silently change questions mid-conversation for a participant who already started.
- Share links and QR codes contain no API keys, private founder notes beyond what the participant interview needs, or unpublished participant responses.

### Participant interview

The published campaign opens an adaptive interview for the participant.

- The approved questions are a guide, not a rigid questionnaire.
- The interviewer adapts to the participant's answers.
- It asks relevant contextual follow-up questions.
- It skips questions the participant has already answered well enough.
- It prioritizes research objectives that still lack evidence.
- It offers neutral suggested responses when a suggestion helps the participant answer.
- It accepts an independent written response.
- It lets the participant expand or revise a suggested response.
- It answers the participant's clarification questions without steering them toward a preferred answer.
- It respects the participant's time and any configured interview limit, including the estimated duration and an explicit stop.
- It ends when enough evidence has been collected for the objectives or when the participant chooses to stop.
- Collecting evidence about an objective is not the same as validating a business assumption. The interview records what was said. It does not tell the participant that the idea has been validated.

### Research analysis

After interviews are completed, the AI research analyst reviews responses against the original research objectives and business assumptions.

For each assumption, the finding is one of:

- Supports the assumption
- Contradicts the assumption
- Provides mixed evidence
- Provides insufficient information

Each finding cites the participant responses it relies on. The analysis states the limits of the sample. It does not describe the business idea as definitively validated from a limited set of interviews.

This screen is the approved automated feedback analysis. It remains a V1 capability.

## Constraints

- Stay inside this brief and later approved prompts. Do not add unrelated product features.
- Keep founder and participant flows usable on a phone.
- Keep AI calls and stored responses behind a server boundary. The browser does not receive provider secrets.
- Use fictional campaign and interview data in public examples.
- Do not name or describe the founder's real startup, real customers, or confidential business details in the public repository.
- Question quality is part of the product: fewer, more specific questions beat a long generic survey.

## Success criteria for this requirements slice

A founder can describe an idea in one prompt, optionally set audience and duration, answer clarification questions when asked, edit the generated objectives and questions, and publish a link and QR code.

Two different ideas can produce different question counts. A vague prompt produces clarification questions before a final guide. The guide favors observed behavior and existing alternatives over leading pitch questions.

A participant can complete or stop an adaptive interview using suggested or written answers. The resulting analysis classifies each assumption only as far as the cited responses allow.
