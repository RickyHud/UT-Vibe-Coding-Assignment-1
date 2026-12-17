# Testing

**Status:** Phase 3 checks were run on December 11, 2026. No live OpenAI request was sent. This machine has no `.env.local` and no `OPENAI_API_KEY`.

## Commands

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Passed. Next.js 16.5.1 built the screens and a dynamic `POST /api/strategy` route. |
| `npx tsx scripts/phase3-checks.ts` | Passed |

The local check covers duration bounds, rejection of a leading question, rejection of too many questions for a 10-minute cap, a forced strategy after the clarification limit, a too-short question, duplicate request ids, the 12-call live rate limit, scripted night-shift (7) versus tool-locker (4) versus a 10-minute night-shift guide (3), a structured-output schema whose root is an object, and a missing API key. The key value was not printed.

## API checks against the local dev server

No model call was made. Demo mode and the missing-key path only.

| Request | Result |
| --- | --- |
| `GET /api/strategy` | `configured: false`, model `gpt-6.1-terra` |
| Live generate | HTTP 503 `missing_key`. No strategy body. |
| Scripted vague productivity prompt | HTTP 200, clarification, 3 predetermined questions |
| Scripted night-shift prompt | HTTP 200, 7 questions, objectives `meals`, `change`, `price`, `simulated: true` |
| Scripted tool-locker prompt | HTTP 200, 4 questions, about 12 minutes, objectives `need`, `pay` |
| Scripted night-shift with 10 minutes | HTTP 200, 3 questions, 10 minutes |
| Same demo request id twice | First HTTP 200, second HTTP 409 `duplicate` |
| Malformed JSON body | HTTP 400 `invalid_input` |

Invalid model output and upstream failures are covered by the validators and the error mapper. They were not produced by a live model. A timeout, a 500 from OpenAI, and a schema miss were not executed against the network.

## Browser

Dev server: http://localhost:3000.

| Flow | Result |
| --- | --- |
| Create Campaign, live mode, vague example, Generate | Passed. The page named `gpt-6.1-terra`, warned that the key is missing, then showed: "The server does not have OPENAI_API_KEY... No strategy was generated." It stayed on the form. |
| Scripted mode, same vague prompt | Passed. Three scripted clarification questions, labeled as predetermined. |
| Continue with labeled assumptions | Passed. Focus-booth demonstration, 5 questions, about 16 minutes, assumptions badged AI-inferred. |
| Move question down | Passed. Question 1 became "What interrupted that session, if anything?" |
| Regenerate one question | Passed. That question changed to an alternate scripted question. The others stayed. |
| Dashboard | Passed. Older campaigns remained, including the published night-shift campaign and its interview counts. New draft labeled "Scripted strategy". |
| Narrow layout | Passed at a 390px-wide viewport. Strategy cards stacked in one column. The Next.js dev indicator overlapped one card; that badge is not part of the app. |

Desktop width was used for the create, clarification, edit, reorder, and regenerate path.

## Not passed, because no live request was sent

These were not claimed as passed:

- A detailed live idea, a vague live idea, and a detailed idea that skips clarification
- Live strategies for parking, robotics, business software, and a restaurant
- Different live question counts or live rationales
- A real OpenAI failure or a real invalid model payload
- Editing a strategy that the model just wrote

The scripted path still shows different objectives and question counts for the night-shift, tool-locker, focus, and 10-minute cases.

## Issue log

| ID | Area | Issue | Result |
| --- | --- | --- | --- |
| 1 | Live model | No API key is configured in this workspace, so live generation was not executed. | Expected. The UI and the route both stop instead of inventing a strategy. |
| 2 | Scripted focus copy | Proceeding without clarification answers on the vague productivity example still uses the canned focus-booth summary, which mentions clarification. | Pre-existing demonstration copy. It is labeled scripted. |
| 3 | Evidence labels | A campaign saved before the Phase 2 sample-quote change keeps the old quotes until it is published again. | Unchanged from Phase 2. Not rechecked. |

## Submission UI — December 17, 2026

Playwright is not installed in this project, so the founder and participant flows were exercised in the browser against http://localhost:3000.

| Flow | Result |
| --- | --- |
| Homepage | Passed. Title, description, idea field, and previous interviews render. The phase label is gone from founder screens. |
| Enter in the idea field | Passed after the fix below. The form stayed on `/` and did not start generation. |
| Questionnaire review | Passed. Title, description, 10 questions, suggested answers, duration, Demo mode, preview, and Approve and Share Interview are present. |
| Participant interview | Passed. A suggested answer filled the reply, Send advanced from question 1 to question 2, and the short practice-interview disclosure stayed visible. |
| Results | Passed. The saved answer appeared, the disclosure is one sentence, and Back to interview returns to the editor. |

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Passed. Next.js 16.5.1 built the homepage, campaign screens, interview, and `POST /api/strategy`. |

### Issue

| | |
| --- | --- |
| Expected | Enter in the homepage description starts a new line, so a founder can write more than one sentence. The button starts generation. |
| Actual | Enter submitted the form and started generation. |
| Correction | Removed the key handler that called `requestSubmit` on Enter. |
| Retest | Typed “A campus laundry pickup for students.” and pressed Enter. The URL stayed `http://localhost:3000/` and the page did not show “Writing questions…”. |

## Still simulated

Participant interviews, suggested replies, follow-ups, sample transcripts, and evidence classifications. Supabase and deployment were not tested.

## Prompt 3A — December 14, 2026

The OpenAI API is not configured on this machine. `.env.local` exists and is gitignored. `OPENAI_API_KEY` is empty. No live model request was sent, and the configured model was not called.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Passed. Next.js loaded `.env.local` and did not print a key. |
| `npx tsx scripts/phase3-checks.ts` | Passed, including a multi-select follow-up check and a question that moves on when the follow-up is blank |

A private founder-written campaign was saved in this browser only. It was not committed, and its business description was not sent to a model. In the interview preview: a single suggestion with no follow-up advanced to the next question; two suggestions stayed selected together; the matching follow-up appeared; Skip left that follow-up; Ask for clarification returned the question's clarification. The guide remained editable in Create Campaign. Regenerating a guide that uses multiple selections or custom follow-ups now asks for confirmation before replacing it.

Live strategy generation, live clarification, and live question regeneration were not run. Phase 3 is not fully verified until an API key is saved locally and one fictional idea is sent through the live strategist.

## Submission check — December 17, 2026

`GET /api/strategy` returned `configured: false`. No model request was sent. Ollama is installed on this laptop only and is not connected to the app, so visitors cannot use it.

The app now seeds a published fictional campaign, `11111111-1111-4111-8111-111111111111`, titled “Demonstration: Night-shift hospital meals.” Existing browser campaigns are left in place. On http://localhost:3000 the homepage listed that campaign and, after the status check, the button read “Open demonstration interview.”

| Flow | Result |
| --- | --- |
| Open `/campaigns/11111111-1111-4111-8111-111111111111/edit` | Passed. Seven specific questions, suggested answers, rationales, the interview link, and a QR code. |
| Open `/i/11111111-1111-4111-8111-111111111111` | Passed. Question 1 of 7. Chose “I ate a meal I had packed before the shift.” A follow-up appeared. Skip moved to question 2. |
| End the interview early | Passed. Partial answers were saved. |
| Open results, then reload | Passed. 1 incomplete interview. The packed-meal quote was still listed. |

Authentication is not implemented. Answers stay in the browser that created them. A different browser, or a cleared site data store, does not see those answers. The interview link itself works in a fresh browser because the campaign is part of the app.

## Public site — December 17, 2026

Vercel was not signed in, and its anonymous local build cannot create symlinks on this Windows account. The public copy is GitHub Pages: https://rickyhud.github.io/UT-Vibe-Coding-Assignment-1/

A fresh browser session, with no data from localhost, showed only “Demonstration: Night-shift hospital meals.” The button read “Open demonstration interview.” The interview link opened question 1 of 7. Choosing “I ate a meal I had packed before the shift.” produced a follow-up. Ending early saved the answer. After a reload, results still showed 1 incomplete interview and that quote. The edit screen showed the public interview link and a QR code.

The public site cannot generate new questions. Only the built-in demonstration id is published as a page. Responses do not leave the browser. There is no login.
