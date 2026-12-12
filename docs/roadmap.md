# MendMap future roadmap

**December 13, 2026 · Proposed priorities.** The [approved MVP](plan.md)
remains the scope of the first release. This backlog covers known omissions,
the demo's extra behavior and ideas to test. The order reflects the risk of
losing a household record, then the value of preparing a call. No delivery
dates or new integrations have been agreed.

## First release after the review

**Ship the three fixes together before adding fields.** They change neither
the stored format nor the hosting origin. The [review](project-review.md)
explains how to reproduce each failure. The saved Sites version 4 has the
same archive hash as public version 3. Deploying it would leave all three
issues in place.

| Order | Work remaining | How to decide it is ready |
| --- | --- | --- |
| 1 | Verify the candidate from a clean checkout and tie it to a reviewed commit. | Install from the lockfile. Run lint, tests, build and both browser suites. Under a held lock, cancel an empty replacement and a repair save. Reload and compare records. Check that a second draft saves once. |
| 2 | Check the reader and cancellation on a physical phone. | Use the [handset procedure](evidence-pack/test-matrix.md#physical-phone-verification). Record picker labels, time to review, selected fields, cancellation, focus and TalkBack speech. Try a failed first reader load and recover manually. Keep the model typed before import. |
| 3 | Publish only after separate authorization and verify the exact package. | Follow the [release checklist](deployment.md#next-release). Verify both the entry script and reader chunk. Repeat the three regression cases with fictional data. Record the live URL, version, hashes and fallback version. |

## What to build next

**First product change to consider — upcoming service visits for saved items.**
The demo already lists them. A household can currently see each date only by
opening its item. Reuse the recorded service date and the existing list
without adding a storage field, reminder service or permissions. Confirm the
need with a fictional two-visit task before implementation.

| Priority | Gap today | Proposed change and acceptance check |
| --- | --- | --- |
| 1 | Service visits on the dashboard are demo-only. | Show today and future visits in local date order for active items. A changed date moves the visit, a cleared date or archive removes it, and restoring the item brings it back. Link to the right timeline. Keep event dates and warranty dates separate. Test midnight, reload, sibling tabs, keyboard and 320 px. |
| 2 | No dedicated serial number. Interview 01 raised it as useful. | If another call needs it, add optional manual text beside model and part. Preserve `0007-A`, allow corrections and blank values, and verify migration and backup compatibility before enabling it. |
| 3 | Long collections have no search or filters. | Try local search by item, brand, model and part. Keep archived results clearly separate. Check duplicate names, leading zeroes, no results, clearing a filter, keyboard focus and performance near the size limit. |
| 4 | People must read or copy details individually during a call. | Test a printable or copyable summary with a field preview and explicit selection. Keep notes, contacts, costs and tickets out unless chosen. Cancel must leave the record unchanged. Never submit a request automatically. |

## Other gaps and options

These are candidates for later decisions. The checks describe proposed work.

| Area | Missing capability | Evidence or safeguard needed first |
| --- | --- | --- |
| Saving and editing | No general unsaved-change warning. Item Add/Edit can still wait for a lock after navigation. Long fields and excess warranty rows can fail only at save. | Explain pending item saves, distinguish leaving from cancellation and focus the affected row or field at the limit. Test retry after a failed write and a return to the same hash. |
| Recovery | No in-app recovery from an unreadable collection beyond Retry. Exports are manual and unencrypted. No backup age indicator. | Start with clear recovery instructions and a backup reminder. Test a damaged fictional copy, blocked storage and quota failure without overwriting the original. Never imply that requesting a download proves it was kept. |
| Restore and deletion | Replacement is all or nothing. No merge, selective restore, undo or individual permanent deletion for items or repairs. | Design a preview for duplicates, conflicts, archived items and linked repairs. Require explicit confirmation for destructive changes. Test cancellation, stale previews and rollback from a separate backup. Keep archive reversible. |
| Document reading | English labels, limited date formats and three PDF pages. Mixed layouts, OCR errors and unfamiliar labels can hide or combine fields. Multiple suggested terms reuse control labels. | Build fictional multi-column, multilingual and low-quality fixtures. Measure missed and incorrect fields, time and memory on phones. Skip ambiguous values, number repeated review controls and retain the manual route. Test that unselected content stays out of storage and export. |
| Service follow-up | No explicit open, completed or canceled visit state, recurring maintenance, or notification when the app is closed. | Observe how people handle reschedules before adding states. Start with an in-app view. Make reminders optional and test denied permissions, date changes and duplicates. Calendar integration requires a separate plan. |
| Comparing costs | Six currencies, one pair of amounts, no fee breakdown, saved quotes or spending reports. | Ask whether a real decision needed any of these. Keep temporary comparisons separate from paid costs, use integer minor units and avoid combining currencies. |
| Languages and access | English interface and OCR, no verified offline launch, installable app or native client. | Test translated labels, local number entry, picker access and speech on target devices. For offline use, test first load, stale workers, asset updates and recovery. Cache only approved app assets. |
| Engineering and release | Browser tests run separately from CI. No automated deployed smoke check. TypeScript project checks omit the Playwright config and browser tests. | Add a separate browser type check and, with approval, a CI browser job. Prove that a failing regression stops the job. Keep publication explicit. Test rollback and recheck storage compatibility before using an older build. |

Any new stored field needs a versioning decision. Update
[collection validation](../src/collection.ts), [migration](../src/repository.ts),
backup validation, demo data and fixtures together. Exercise existing version 1
records, version 2 households and exported files through edit, restore and
re-export. Preserve IDs, links, scoped terms and leading zeroes. A deployed
rollback cannot reverse a data migration.

## Questions to test

1. Run the [fictional call task](problem-brief.md#how-we-will-judge-usefulness)
   without the demo. Record independent completion, prompts and errors. Can
   the participant explain why a motor term says nothing about the board?
2. Give two items service dates and reschedule one. Can the person find the
   next visit from the dashboard? Compare today's timeline lookup with a
   proposed list. Record confusion between faults, visits and expiry dates.
3. Ask which identifiers a provider actually requested and what was hard to
   retrieve. Prefer the serial field if that gap recurs. If entry effort
   prevents starting a record, simplify the current flow first.

Keep only anonymous categories and outcomes with permission. One reported
repair cannot establish adoption, time saved, OCR accuracy or financial benefit.

## Decisions outside this backlog

- Accounts, cloud sync, shared households, a backend, analytics, external
  integrations and remote document processing require a separately approved
  plan for access, consent, retention, deletion, failure and recovery.
- Source-document storage would change the privacy promise. Keep files,
  raw text and excerpts out of records, backups, logs and telemetry.
- Automatic provider lookup, service booking, ticket submission, parts
  catalogs, price feeds and depreciation forecasts are outside the MVP.
  Revisit only with a demonstrated need and a reliable source.
- Leave eligibility to the provider. Do not infer whole-item expiry from a
  part, promise savings or turn a price comparison into safety advice.
  A design-system replacement also remains outside the first release.
