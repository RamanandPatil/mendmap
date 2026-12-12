# MendMap Codex Evidence Pack

This pack records the real project lifecycle. Add evidence as each stage happens;
do not reconstruct or invent it later.

## Hosted release · 2026-12-11

ChatGPT Sites reported a successful owner-private deployment of the Vite production build at [MendMap](https://mendmap.boxypaper32.chatgpt.site). The Sites source commit was `12a5c756f5b4cb270e6ed55d21fef113f60d2344`. The static bundle includes the PDF and OCR assets used for on-device document import.

Later that day, the owner requested public access. Sites confirmed that anyone with the link can open MendMap (access policy revision 2).

All 56 Vitest tests passed. All 20 Playwright tests passed in Microsoft Edge against the packaged production build served locally. These included restoring a backup and reviewing fields extracted from a scanned receipt.

### Expanded fictional demo

The main React app now seeds ten sample items, including one archived fan. The demo dashboard lists dated repair visits and whole-item warranty end dates relative to the visitor's local day. All 57 Vitest tests passed, including rescheduling a sample repair and reopening a fresh demo. An Edge test against the production build edited the dishwasher warranty, checked that its service reminder remained visible, and reloaded into the original saved household. The TypeScript/Vite build and Oxlint passed.

Twenty of the 21 Edge checks passed together. The backup test timed out waiting for the native file chooser and passed on a later isolated run. Sites deployed commit `fde69e44830809372fe9d39fc0efe7cdc397d6d0`; an HTTP request to the public homepage returned 200 and referenced the JavaScript bundle from the tested build.

## Understand

### Interview 01 · Washing-machine repair

The collaborator walked through a past repair in this chat on December 8,
2026, and on December 9 asked to count that account as the first interview.
This paraphrase records the steps they recalled. The incident date is unknown.

**Reported experience.** When the washing machine malfunctioned, the person
needed to raise a repair request. They lacked the support phone number and
had difficulty finding the exact model and purchase date. They searched
email, SMS, and bills. After finding the number, they contacted support and
provided the part number, model number, purchase date, and how the machine
was bought. They were unsure whether the warranty period had elapsed. A
service visit followed and the machine was repaired.

**Follow-up on finding the details.** The participant identified the model
or serial number and the purchase date as the hardest details to retrieve.
They found the model number on a sticker on a back corner of the machine.
They recovered the purchase date by searching email, SMS, and transaction
history around the month they vaguely remembered.

**Follow-up on coverage.** The participant reported that the repair was
covered. A panel sticker displayed a ten-year warranty. They later learned
that this term applied only to the motor. Other parts, including the PCB
control board involved in this repair, had a one-year warranty.

**Suggestions from the collaborator.** Save purchase details and the model
number alongside support email and website. Consider a direct link to chat
or ticket creation. The phone was the contact method used in this episode.
In the follow-up, the participant prioritized saving model and serial
numbers, purchase date, support routes, and each warranty term alongside
a free-text description of what it covers. Examples included the whole
machine, the motor only, or all parts except the motor. They wanted to
update support details when they change and keep every field editable in
the first release. They would revisit edit restrictions after more cases.

**Follow-up on timing.** Looking back, the participant would have preferred
to save the details at purchase, or by installation at the latest. They
identified installation as a practical opportunity because the technician
would have been there to explain the machine and how to use it.

**Design decision.** Prioritize a local repair-request summary on the item
page. Allow partial records and make missing warranty information explicit.
Keep the repair timeline and calculator in the planned MVP.
[Field choices and success criteria](../plan.md)

**Still to validate.** Whether people would save these details in advance,
which fields recur across providers, and whether direct links help. This
account did not address repair-versus-replace decisions.

**Codex work.** Inspected Git state and starter source, reviewed the project
documents, and revised the documented MVP from the supplied account.
Model identified in the session as GPT-6-based Codex. Exact model variant
and reasoning effort were not recorded.

### 2026-12-09 · Form design and document import request

The collaborator asked for an optional way to supply a receipt or warranty
as a PDF or image and read product, model, and warranty details from it.
This is a feature request following the December 8 account. That account
establishes the search through bills, email, and SMS. It provides no
measurement of extraction accuracy, time saved, or willingness to enter
details at purchase.

The design places reusable facts on the item form and incident-specific
facts on a dated repair entry. The proposed import reads files on-device
and presents field suggestions for confirmation. Document retention is
outside the initial scope. Work in this step was limited to requirements.
[Forms, import behavior, and acceptance criteria](../plan.md)

The collaborator clarified the order of entry options. Manual entry comes
first and covers every item field. Receipt and warranty import are optional.
The user must be able to correct a suggested value before or after saving
and type any detail the document reader misses. The plan now includes a
manual-only walkthrough and a partially legible receipt as acceptance cases.

### 2026-12-09 · Understand-stage problem brief

The [problem brief](../problem-brief.md) draws on the December 8 account
and distinguishes the collaborator's feature requests from that experience.
It adds a short interview guide, a blank anonymous feedback entry, and a
fictional repair-preparation task for a later usability check. Interview 01
is complete and sufficient for this round of Understand. The fictional task remains untried
with the participant.

## Plan

### 2026-12-09 · MVP plan approved

The collaborator approved the four-week plan and the documentation step in
this chat. The first milestone is a manual repair passport that works with
an incomplete item record. The later milestones cover repair history,
cost comparison and backup, then optional on-device document import and
release preparation. The next approval is for Week 1 implementation.
[Approved stack, milestones, and acceptance checks](../plan.md#approved-implementation-plan)

Codex inspected the clean working tree at `961ba71`, the starter app,
package scripts, and existing project documents. It proposed the plan and
recorded the collaborator's approval here. The session identified Codex
as GPT-6-based. The exact model variant and reasoning effort were not recorded.

### 2026-12-09 · Plan review using the completed interview

The revised plan proposes editable warranty terms paired with their scope.
Its primary acceptance case is preparing a call for a fictional control-board
fault when the motor and other parts have different terms. The architecture
describes the existing Week 1 baseline and proposes the storage upgrade,
backup validation, and on-device document review for later work. This stage
produced documentation. The new checks are proposed acceptance criteria.
[MVP plan](../plan.md) · [Architecture](../architecture.md)

## Build

### 2026-12-09 · Week 1 manual repair passport

The collaborator approved starting Week 1 in this chat. Codex implemented
manual Add and Edit, a household dashboard, and a contact-first repair
summary. Each item has its own versioned browser storage entry. The
dashboard includes all recorded end dates from today forward, soonest first.
Local commit `004b852` contains the feature and its tests.
[Item rules and storage](../../src/items.ts) · [Manual form](../../src/ItemForm.tsx)

For this Build, Test, and Document work, the session identified Codex as
GPT-6-based. The exact model variant and reasoning effort were not recorded.

## Test

### 2026-12-10 · Acceptance test stage

Vitest passed 54 of 54 tests. The production Edge suite passed 13 of 17.
The item and repair forms failed error-focus and description checks. Add and
Edit both lacked the planned document upload actions. Lint and production
build passed. The [acceptance matrix](test-matrix.md) records the reproduction
steps, accessibility results, run history and remaining device checks.

The follow-up fixed field focus and error descriptions, enabled on-device
receipt and warranty imports, and passed 56 Vitest cases and 20 production
Edge cases. The [follow-up record](test-matrix.md#follow-up) includes the new
document fixtures, privacy checks and timings. The touch-enabled WebKit run
passed 17 of 20 tests, with two keyboard failures and a sibling-tab refresh
failure after clearing storage.

After the WebKit fixes, the three regressions passed five repetitions each.
The complete WebKit and Edge suites each passed all 20 cases, and Vitest
passed all 56. [Latest verification](test-matrix.md#webkit-regression-verification)

### 2026-12-09 · Week 1 checks

- `npm test` passed all seven tests across two files. Cases include
  inclusive end dates, missing dates, invalid fields, stale edits,
  name-only persistence, editing a model with a leading zero, dashboard
  ordering, and retry after a failed save.
  [Item tests](../../src/items.test.ts) · [Form and dashboard tests](../../src/App.test.tsx)
- `npm run lint` passed. The first `npm run build` caught an unsupported
  test query option. After its removal, TypeScript and the Vite production
  build passed.
- Codex exercised the production build in headless Edge at a 360 × 800 CSS
  pixel viewport, using a temporary browser profile and fictional data.
  Keyboard navigation reached Add, Save, Edit, More details, and Dashboard.
  A name-only washing machine survived reload with warranty status “Unknown.”
  After editing, the summary displayed model `007-A`, part `P-01`, and the
  saved support phone. The empty and populated dashboard, Add, Edit, and
  repair summary fit the viewport without horizontal overflow.
- Physical-device and screen-reader checks remain open.

## Review

On December 11, Codex reviewed the app and tests against `0da4476`. The owner
reported completing TalkBack and mobile feature testing on the public site and
requested a PR for the fixes. The review report lists findings by severity,
prior issue dispositions, and verification of the review build. The session
identified Codex as GPT-6-based. The exact variant and reasoning effort were
not recorded. [Review report](../review.md) · [Draft PR #1](https://github.com/RamanandPatil/mendmap/pull/1)

## Document

### 2026-12-09 · Week 1 usage

Codex updated the project README with the manual workflow, local storage
behavior, check commands, and remaining milestones. [Project README](../../README.md)

## Ship
- Repository and release/live URL:
- Deployment verification:
- Codex capabilities used:
- Model and reasoning effort actually used:

## Automate
- Workflow or automation link:
- What it runs:
- Actual verification:
- Model and reasoning effort actually used:

## Local MVP milestone checks · 2026-12-09

| Milestone | Implemented and exercised | Verification |
| --- | --- | --- |
| Shell | Shared page frame, surface and action styles, keyboard skip link and main focus target. | 8 Vitest tests passed. Oxlint and production build passed. |
| Dashboard and demo | Dashboard lists upcoming whole-item dates. Fictional household opens, accepts a new item and exits without changing the household in storage. | 9 Vitest tests passed. Oxlint and production build passed. |
| Item lifecycle | Name-only creation and editing, archive with model preserved, exclusion from upcoming dates and return to the collection. | 10 Vitest tests passed. Oxlint and production build passed. |
| Warranty and repair timeline | Migrated free-text term to an editable row, added a second scope without deriving an end date, created two repairs, updated the earlier outcome and cost, and reopened the timeline. Item and repair edits use one versioned collection. | 12 Vitest tests passed. Oxlint and production build passed. |
| Cost calculator | Exact decimal precision, signed replacement-minus-repair calculation, lower/equal costs, zero, invalid inputs, currency selection and return to the item without storing quotes. | 14 Vitest tests passed. Oxlint and production build passed. |
| Browser persistence and JSON backup | Exported and restored a complete fixture. Exercised cancellation, confirmed empty restore, schema and size errors, legacy migration, stale edits and previews, unavailable locks, and quota failure with retry. | 41 Vitest tests in five files passed. Oxlint and TypeScript/Vite production build passed. |

### Production browser checks

Headless Microsoft Edge served the production bundle from a loopback address using a fresh temporary profile and fictional items. Two tabs queued item saves behind a held native Web Lock. Both items appeared after the lock was released. A repair outcome was saved, demo mode opened and exited, and Edge downloaded a JSON backup. A confirmed empty restore cleared the household. Restoring the downloaded file reproduced the original items, repairs and IDs.

At 320 CSS pixels the empty dashboard, Add form, repair editor, timeline, calculator, fictional dashboard and backup preview had no horizontal overflow. This run used desktop browser emulation. Physical phone and screen-reader checks remain open.

The first backup build and UI run caught a Windows module-name collision between the backup page and its file reader. Distinct filenames resolved it. The final verification ran `npm test`, `npm run lint`, `npm run build` and `git diff --check`. The document OCR workflow remains a separate planned milestone.
