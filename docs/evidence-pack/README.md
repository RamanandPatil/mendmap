# MendMap Codex Evidence Pack

This pack records the real project lifecycle. Add evidence as each stage happens;
do not reconstruct or invent it later.

## Understand

### 2026-12-08 · Preparing a washing-machine repair request

**Source.** One firsthand account shared by the project collaborator in this
chat on December 8. This entry paraphrases the account. The incident date
was unspecified.

**Reported experience.** When the washing machine malfunctioned, the person
needed to raise a repair request. They lacked the support phone number and
had difficulty finding the exact model and purchase date. They searched
email, SMS, and bills. After finding the number, they contacted support and
provided the part number, model number, purchase date, and how the machine
was bought. They were unsure whether the warranty period had elapsed. A
service visit followed and the machine was repaired. The account leaves the
actual warranty outcome and cost unspecified.

**Suggestions from the collaborator.** Save purchase details and the model
number alongside support email and website. Consider a direct link to chat
or ticket creation. The phone was the contact method used in this episode.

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

## Build
- Features and commit links:
- Codex capabilities used:
- Model and reasoning effort actually used:
- Human changes/review:

## Test
- Commands and actual results:
- Codex capabilities used:
- Model and reasoning effort actually used:
- Remaining gaps:

## Review
- Review/PR link:
- Findings and responses:
- Model and reasoning effort actually used:

## Document
- Documentation links:
- Codex capabilities used:
- Model and reasoning effort actually used:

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
