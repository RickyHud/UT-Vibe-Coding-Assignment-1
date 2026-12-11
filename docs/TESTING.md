# Testing

**Status:** Phase 2 checks were run on December 11, 2026. No live model or database was involved.

## Commands

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Passed. Next.js 16.5.1 produced the dashboard, create, edit, review, results, and interview routes. |

The production build was run after the last code changes to the scripted scenarios and interview copy.

## Browser walkthrough

Local server: http://localhost:3000. Data stayed in the browser.

| Flow | Result |
| --- | --- |
| Empty dashboard, then Create Campaign | Passed. Counts started at zero. |
| Night-shift example | Passed. Simulated workflow, then 7 questions, about 22 minutes. Founder-provided facts and AI-inferred assumptions were labeled. |
| Edit and reorder | Passed. Moving the first question down changed the guide. Review & Share showed the new order. |
| Publish, copy link, QR code | Passed. The link was `http://localhost:3000/i/...`. An SVG QR code rendered. |
| Participant interview | Passed. Suggested reply filled the composer. Sending it produced a scripted follow-up. Clarification returned a neutral explanation. Skip advanced the guide. Skipping the rest reached Interview complete. |
| Early exit | Passed. Start another demonstration, then End interview, then Confirm end, showed Interview ended early. |
| Results | Passed. Total, completed, and incomplete counts updated. Scripted samples (Riley Chen and Jordan Patel) were labeled fictional. The browser transcript was labeled separately. Limitations said the set does not validate the idea. |
| Vague example | Passed. "I want to build an app that helps people be more productive." stopped for three clarification questions. After answers, the focus-booth scenario showed 5 questions and about 16 minutes. |
| Tool-locker example | Passed. 4 questions and about 12 minutes. |
| Dashboard after those campaigns | Passed. Drafts and the published night-shift campaign were listed with interview counts. |
| Narrow layout | Passed. At a 390px-wide viewport the dashboard stats stacked, and the interview used a single chat column with left and right bubbles. |

Desktop width was used for the full create, publish, interview, and results path. The narrow viewport was checked on the dashboard and the completed interview.

## Issue log

| ID | Area | Issue | Fix | Result |
| --- | --- | --- | --- | --- |
| 1 | Results copy | The limitations line said "1 browser interviews". | Use the singular when the count is 1. | Fixed in `results-view.tsx`. Not re-checked in the browser after the text change. |
| 2 | Evidence labels | The first night-shift samples mixed supporting and contradicting quotes on every assumption, so the screen could not show a clean Supports or Contradicts label. | Sample quotes for the meal questions now agree, and the change questions now both contradict the locker assumption. Price quotes stay mixed. The tool-locker pay question stays uncertain. | Fixed in `scenarios.ts`. Not re-checked in the browser. A campaign created before this change keeps its old stored samples until it is published again. |

## Not tested

- Live OpenAI responses. Phase 2 does not call a model.
- Supabase authentication or a hosted database.
- Production deployment.
- Copy-to-clipboard permission denial.
- A second browser profile. Storage is per browser.
