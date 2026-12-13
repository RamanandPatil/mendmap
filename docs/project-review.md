# MendMap project review

**December 13, 2026** · Reviewed [main at e49ff96](https://github.com/RamanandPatil/mendmap/commit/e49ff965e93bf41a7795f38cd02e083dd1b3bda2)
and the local fixes described below. [Verification results](evidence-pack/test-matrix.md#december-13-recheck) ·
[Future roadmap](roadmap.md) · [Deployment checklist](deployment.md#next-release)

## Why MendMap?

**Mend** is what the household wants to do. **Map** is how the product helps
someone get there. Start with the item, find the support route, identify the
part and its term, then follow the repair from first fault to service outcome.
For example, someone calling about a control board can find its one-year term
without mistaking a ten-year motor warranty for whole-item coverage.

The [first README](https://github.com/RamanandPatil/mendmap/blob/28e66dacc9ac5bc1c67d38700fcd975df8a51708/README.md)
already uses **MendMap**. The repository describes a repair tracker throughout.
This explanation connects the name to today's workflow. The reviewed history
contains no recorded naming discussion or earlier product called “Mind Map.”

## Release decision

**The local fixes are ready for release review. Hold full production sign-off.**
The [public app](https://mendmap.boxypaper32.chatgpt.site) still uses the
earlier bundle. It supports a fictional walkthrough, but the three defects
below can affect real household records. Use a separate backup before
replacement, wait for submitted writes to finish and check imported values
for unrelated text. There is no automatic undo.

The next release needs the corrected bundle, a physical phone and TalkBack
recovery check, and a live check after authorized deployment. A successful
workflow or an existing saved Sites version cannot establish those results.

## Eight stages

| Stage | What the review established | Decision or remaining work |
| --- | --- | --- |
| 1. Plan | [One account](problem-brief.md#recorded-evidence) informed the [four milestones](plan.md#delivery-against-the-plan). A name alone is enough to start. | Keep call preparation first. Measure usefulness with the fictional task before claiming time saved. |
| 2. Create | The [manual form](../src/ItemForm.tsx), contact-first summary and [fictional household](../src/demo.ts) demonstrate how scattered facts fit together. | Keep upload optional. Explain why the sample dashboard shows visits that the saved household lacks. |
| 3. Build | Static React and TypeScript, hash routes, browser storage, local document workers and versioned JSON implement the planned workflows. [Design](architecture.md) | Retain the existing schema. The fixes change cancellation and suggestion filtering only. |
| 4. Test | Before changes, 57 Vitest tests and 25 cases per browser passed. Additional probes exposed three gaps. After fixes, 58 and 28 per browser passed. | Keep the new cases. Emulation leaves physical picker interaction, speech and handset performance open. |
| 5. Publish | Sites records a successful public version 3 deployment. Version 4 is saved with an identical archive hash and no deployment ID. [Source and asset checks](evidence-pack/README.md#release-recheck) | Package a fresh candidate from the reviewed changes. Keep the existing origin and public audience. |
| 6. Review | Traced user actions through forms, navigation, validation, locked writes, backup and file processing. Reproduced the three findings below in both engines. | Local fixes verified. Earlier [December 11 findings](review.md#findings-by-severity) remain separately dated. |
| 7. Document | The [README](../README.md), plan, architecture, deployment guide, screenshots and evidence describe different parts of the same workflow. | Use the dated matrix for results and the roadmap for proposals. The original plan remains the approval record. |
| 8. Ship | [Main CI](https://github.com/RamanandPatil/mendmap/actions/runs/49007470444) passed, including the release instructions. Deployment and verification of this candidate remain outstanding. | Confirm the release commit, asset hashes, live behavior and fallback version. Record the result separately from publication. |

The original evidence pack calls discovery **Understand** and records
**Automate** separately. The table includes discovery under Plan and
automation under Build and Ship. Publish identifies what reached hosting.
Ship checks whether that specific version works for a household and can be
rolled back.

## Findings and fixes

All reproductions used isolated fictional data. The first two require a
delayed write. The third requires explicitly accepting a suggested field.

| Priority and location | Reproduction and impact on the old build | Local change and test |
| --- | --- | --- |
| High · [Backup](../src/BackupPage.tsx) | Hold the household lock, confirm an empty replacement and activate **Cancel** while waiting. The dashboard showed the old item until release of the lock, then the household was empty even after reload. | Cancel withdraws the queued lock request. The [browser case](../tests/browser/acceptance.e2e.ts) waits behind the queue, reloads and compares the full original household. |
| High · [Repair editor](../src/Timeline.tsx) | Hold the lock, save a repair, cancel it and open a new draft on the same item. Releasing the lock saved the first entry and closed the second editor, losing the draft. | Each submission owns its cancellation signal. A canceled request cannot close a later editor. The test verifies the original collection, saves the second draft and reloads it. |
| High · [Document suggestions](../src/documentSuggestions.ts) | In a fictional text PDF, place a payment label on the same line as the seller. Selecting the seller and saving also stored the extra text. Standalone labels were already ignored. | Skip lines with recognized embedded billing or payment labels. [Rule tests](../src/documentSuggestions.test.ts) cover warranty pairing across a gap. The [PDF case](../tests/browser/document-import.e2e.ts) checks the review, typed seller, clean model, storage and downloaded JSON. |

The [repository](../src/repository.ts) checks for cancellation before starting
the synchronous write. A completed write cannot be reversed by pressing
Cancel. The importer uses English label patterns. It can still miss unusual
wording or OCR mistakes. Earlier saved fields and downloaded backups are
unchanged. Review any previously imported values and edit them if necessary.

## Code review by area

| Area inspected | What holds and what remains |
| --- | --- |
| [Entry point](../src/main.tsx), [App](../src/App.tsx), [Shell](../src/Shell.tsx), [Link](../src/Link.tsx) and styles | Route focus, keyboard links, demo isolation and generic item titles are covered. A new screen visit is protected from a delayed redirect. Navigation alone can still leave a submitted write queued. |
| [Items](../src/items.ts), [warranty rows](../src/WarrantyFields.tsx) and [form errors](../src/formError.tsx) | Identifiers are strings. Only the whole-item date sets status, through the local end day. Missing dates remain Unknown. At review time some length and row limits surfaced only at collection validation. The [local follow-up](evidence-pack/README.md#form-limits) checks them in the forms. |
| [Repairs](../src/repairs.ts), [money](../src/money.ts) and [comparison](../src/Calculator.tsx) | The timeline sorts by event date and keeps service date and paid cost separate. Replacement price − repair quote uses integer minor units in a single currency. Quotes disappear on exit. No claim about total lifetime cost follows. |
| [Schema](../src/collection.ts), [backup](../src/backup.ts) and persistence | Validation, legacy migration, parent IDs, stale snapshots and quota failure are covered. Storage and exports are readable. Damaged data blocks normal access. A rollback of app files cannot recover lost records. |
| [Review dialog](../src/DocumentImport.tsx), [reader](../src/readDocument.ts) and [OCR](../src/documentOcr.ts) | Imports stay optional. Choices start unchecked, review can be canceled and the draft survives reader errors. Sample request checks cover the exercised paths. They cannot certify all input layouts, host traffic or device memory limits. |
| [Vite](../vite.config.ts), [dependencies](../package.json), lockfile, TypeScript, lint, [Playwright](../playwright.config.ts) and [CI](../.github/workflows/ci.yml) | Reader assets ship with the static build. CI runs lint, unit tests and a production build. Browser tests run separately. The TypeScript projects include app sources and Vite config, leaving the browser suite outside the build's type checks. |

## What is fictional?

| Material | How to interpret it |
| --- | --- |
| [Demo](../src/demo.ts) and [screenshots](../README.md#screenshots) | Nine active items, one archived fan and six repairs, including names, brands, contacts, dates, tickets, terms and prices, are invented. Dates move with the local day. The demo uses real app controls backed by temporary memory. |
| [Receipt](../tests/browser/fixtures/fictional-phone-receipt.png), [locked PDF](../tests/browser/fixtures/locked-fictional.pdf), generated tests and USD 80 versus USD 300 | Fictional inputs exercise actual local reading and arithmetic. The USD 220 difference is an example estimate. No provider quote, actual savings or eligibility was verified. |
| [Interview 01](evidence-pack/README.md#interview-01--washing-machine-repair) | One anonymized recollection. It motivated the design. The demo washer is a separate example. No population estimate or observed usability result follows. |
| [Earlier mobile report](evidence-pack/test-matrix.md#physical-phone-verification) | Owner-reported TalkBack and feature testing on an earlier publication. No timed handset run for this candidate is recorded. |
| [Reproduced evidence](evidence-pack/test-matrix.md#december-13-recheck) | Actual local test executions, build checks and read-only hosted checks. Outside the demo, ordinary saves affect the selected browser profile. Downloaded files persist independently. |
