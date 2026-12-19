# MendMap future roadmap

**December 13, 2026 · Proposed priorities.** The [approved MVP](plan.md)
remains the scope of the first release. This backlog covers known omissions,
the demo's extra behavior and ideas to test. The order reflects the risk of
losing a household record, then the value of preparing a call. No delivery
dates or new integrations have been agreed.

## Next release checks

**Release status.** The three [review fixes](project-review.md#findings-and-fixes)
merged into `main` at `d7a63f8` and [CI passed](https://github.com/RamanandPatil/mendmap/actions/runs/49019297076).
The [first nine improvements](https://github.com/RamanandPatil/mendmap/pull/4)
merged at `e40ef59`, including the [Add and Edit cancellation fix](evidence-pack/README.md#item-save-cancellation).
[Sites version 6](evidence-pack/README.md#sites-version-6) introduced household
format 3. [Version 7](evidence-pack/README.md#sites-version-7) shipped the
restore comparison from `cd7976e` and kept that format. Version 6 remains a
rollback candidate for format 3 only. The repair status build writes
format 4. Schedules introduced format 5 and maintenance history uses format 6. A compatible
rollback has not been tested.

| Order | Work remaining | How to decide it is ready |
| --- | --- | --- |
| 1 | Verify the candidate from a clean checkout and tie it to a reviewed commit. | Install from the lockfile. Run lint, tests, build and both browser suites. Under a held lock, cancel Add, Edit, a repair save and an empty replacement. Reload and compare records. Check that a second draft saves once. |
| 2 | Check the reader and cancellation on a physical phone. | Use the [handset procedure](evidence-pack/test-matrix.md#physical-phone-verification). Record picker labels, time to review, selected fields, cancellation, focus and TalkBack speech. Try a failed first reader load and recover manually. Keep the model typed before import. |
| 3 | Publish only after separate authorization and verify the exact package. | Follow the [release checklist](deployment.md#next-release). Verify both the entry script and reader chunk. Repeat the cancellation, receipt and two-visit cases with fictional data. Record the live URL, version, hashes and fallback version. |

## Included in the first nine improvements

**Automatic JSON file backup.** A supporting browser can update a chosen
file after each successful household save. The dashboard shows the latest
verified status. External edits stop updates. Manual download and confirmed
restore remain available. Cloud backup is deferred. See the
[connection and recovery checks](evidence-pack/README.md#automatic-file-backup).

**Storage recovery guidance.** MendMap distinguishes blocked storage from
unreadable records. Retry reads the household again. The recovery screen
explains how to use an existing backup in a separate profile while keeping
the original intact. See the [recovery checks](evidence-pack/README.md#storage-recovery).

**Item, repair and warranty limits.** The forms flag long text and the
first warranty row beyond 100 filled rows. Saving focuses the affected
control. Correcting the draft preserves the other entries. See the
[boundary and retry checks](evidence-pack/README.md#form-limits).

**Unsaved item and repair changes.** Leaving a changed form asks whether
to keep editing or discard the edits. Applied document details count.
Cancel still withdraws a waiting save. Browsers may suppress warnings on
reload or tab close. See the [navigation checks](evidence-pack/README.md#unsaved-changes).

**Copyable repair requests.** Choose a saved issue and individual details,
edit the message, then copy it. The draft stays separate from the record.
See the [request checks](evidence-pack/README.md#repair-request-drafts).

**Collection search.** Search by part of the item name, brand, model,
serial or part number. Archived matches stay separate. Search leaves
service visits and warranty dates unchanged. See the [search checks](evidence-pack/README.md#collection-search).

**Optional serial numbers.** Approved after the original MVP plan. Add,
Edit and the call summary now distinguish serial, model and part numbers.
The field is manual. Older records open with a blank serial. See the
[migration and backup checks](evidence-pack/README.md#serial-numbers).

**Upcoming service visits for saved items.** The approved dashboard change
lists today's and future visits for active items in service-date order.
It reuses repair records and requires no new permissions or backup fields.
See the [two-visit verification](evidence-pack/README.md#saved-service-visits).
Observing a household member use the list remains an open research task.

## Restore preview in Sites version 7

Before replacement, review added, changed, removed and unchanged items
and repairs. Archived items are included. If a concurrent save makes the
preview stale, review the file again. See the
[restore comparison checks](evidence-pack/README.md#restore-comparison).

## Backup history in the local build

Opt in to keep five snapshots in this browser. Save one manually or
before a confirmed replacement. Preview, download or delete individual
copies. A failed recovery snapshot stops replacement. See the
[retention and recovery checks](evidence-pack/README.md#backup-history).

## Backup verification in the local build

**Verify backup** checks the selected file, reports counts and repair
links, and compares it with the active household without restoring it.
See the [verification checks](evidence-pack/README.md#backup-verification).

## Detailed comparison in the local build

Open **View differences** in verification, a file restore preview or a
snapshot preview. Filter items and repairs by change type and expand
one record to inspect its fields. See the
[detailed comparison checks](evidence-pack/README.md#detailed-backup-comparison).

## Selective item recovery in the local build

From a file or snapshot preview, open an added item and choose
**Recover this item** to bring back the item and all its linked repairs
without changing existing records. See the [recovery steps](../README.md#recover-one-missing-item)
and [verification results](evidence-pack/README.md#selective-item-recovery).

## Individual repair recovery in the local build

Open an added repair in a file or snapshot restore preview and choose
**Recover this repair**. The original item ID must still exist. Recovery
keeps the current item and every other repair intact. See the
[recovery steps](../README.md#recover-one-missing-repair) and
[verification results](evidence-pack/README.md#individual-repair-recovery).

## Warranty document review in the local build

Each component suggestion has a numbered scope, term and checkbox. A
selected blank term keeps the review open for correction or deselection
before any details reach the item form. See the [review steps](../README.md#fill-gaps-from-a-receipt-or-warranty)
and [verification results](evidence-pack/README.md#warranty-document-review).

## Joined document fields in the local build

The reader separates clearly labeled fields on a shared line. It warns
when values conflict or warranty pairs are ambiguous, and keeps other
readable suggestions available. See the [review example](screenshots/document-fields.png)
and [verification results](evidence-pack/README.md#joined-document-fields).

## Document dates in the local build

Receipts and warranties can suggest dates with English month names or
unambiguous numbers. If a date has two possible readings or conflicts with
another value, the [review](screenshots/document-dates.png) identifies the
field to enter manually. See the [verification results](evidence-pack/README.md#document-date-recognition).

## Repair follow-up in the local build

Open repairs and Scheduled visits whose dates have passed appear in
[Needs attention](screenshots/repair-follow-up.png). Users can reschedule
or close a repair in the timeline. Status is optional and older records
remain unmarked. See the [verification results](evidence-pack/README.md#repair-follow-up).

## Repair spending in the local build

Each item's [spending summary](screenshots/repair-spending.png) totals
recorded costs per currency and counts missing amounts separately from
free repairs. See the [verification results](evidence-pack/README.md#repair-spending).

## Household spending in the local build

The dashboard summarizes active items across all years. The
[report](screenshots/household-spending.png) groups costs by item and
currency, filters by event year and can include archived items. See the
[verification results](evidence-pack/README.md#household-spending).

## Itemized comparison in the local build

The calculator now offers a [detailed cost breakdown](screenshots/itemized-comparison.png)
alongside the original two amounts. Both estimates are temporary and stay
separate from actual spending. See the [verification results](evidence-pack/README.md#itemized-comparison).

## Two repair quotes in the local build

The calculator can [compare two repair quotes](screenshots/two-quotes.png)
with each other and with a shared replacement price. It supports simple
totals and detailed charges. See the [verification results](evidence-pack/README.md#two-repair-quotes).

## Browser type checking in the local build

`npm run typecheck:browser` checks the Playwright configuration and
browser tests. The standard build includes the same check before bundling.
See the [failure and recovery check](evidence-pack/README.md#browser-type-checking).

## Chromium browser checks

The [CI workflow](../.github/workflows/ci.yml) runs Playwright against a
fresh production build on pull requests and pushes to `main`. See the
[verification record](evidence-pack/README.md#chromium-browser-checks).

## Dashboard repair actions in the local build

Both repair lists offer [Reschedule, Mark completed and View details](screenshots/repair-actions.png).
The actions update the selected repair or focus its timeline entry. See
the [verification results](evidence-pack/README.md#dashboard-repair-actions).

## Recurring maintenance in the local build

[Maintenance schedules](screenshots/maintenance-item.png) support multiple
tasks per item, calendar month intervals, notes, rescheduling, pause,
resume and confirmed removal. The dashboard shows active reminders.
See the [verification results](evidence-pack/README.md#recurring-maintenance).

Improvement 28 adds [maintenance history](screenshots/maintenance-history.png).
Mark done accepts a completion date and optional notes. The latest completion
appears on the reminder. Renaming or removing the schedule preserves past
work. [Local checks](evidence-pack/README.md#maintenance-completion-history)
cover migration, backup and restore.

Improvement 29 adds [editing](screenshots/maintenance-correction.png)
and [confirmed deletion](screenshots/maintenance-delete.png) for individual
maintenance completions. The current reminder remains selected unless the
user chooses a different date. See the [local checks](evidence-pack/README.md#maintenance-history-corrections).

## What to build next

These are candidates for later decisions. The checks describe proposed work.

| Area | Missing capability | Evidence or safeguard needed first |
| --- | --- | --- |
| Backup portability | Local history disappears with browser site data. The connected file keeps one snapshot. Backups are unencrypted. | Check whether people can locate and restore a downloaded copy in a fresh profile. Never imply that requesting a download proves it was kept. |
| Restore and deletion | Recovery handles missing records only. There is no conflict resolution, undo or permanent deletion of individual items or repairs. | Test how people distinguish versions of a changed record before offering conflict resolution. Keep explicit confirmation and protect newer edits. |
| Document reading | English labels and month names, four-digit years and three PDF pages. Unfamiliar labels, poor scans and complex layouts can still hide or combine fields. | Extend the two-column checks with multilingual and low-quality fixtures. Measure missed and incorrect fields, time and memory on phones. Retain manual entry and check that unselected content stays out of storage and export. |
| Service follow-up | No notification when the app is closed. | Observe how people handle reschedules and missed visits. Make notifications optional and test denied permissions, date changes and duplicates. Calendar integration requires a separate plan. |
| Comparing costs | Two temporary quotes, six currencies, fixed fee categories and no saved quotes. | Check whether people need to revisit estimates later. Keep estimates separate from paid costs, use integer minor units and avoid combining currencies. |
| Languages and access | English interface and OCR, no verified offline launch, installable app or native client. | Test translated labels, local number entry, picker access and speech on target devices. For offline use, test first load, stale workers, asset updates and recovery. Cache only approved app assets. |
| Engineering and release | Touch WebKit is a manual release check. No automated deployed smoke check. | Keep publication explicit. Test rollback and recheck storage compatibility before using an older build. |

Any new stored field needs a versioning decision. Update
[collection validation](../src/collection.ts), [migration](../src/repository.ts),
backup validation, demo data and fixtures together. Exercise existing version 1
records, version 2 through 6 households and exported files through edit, restore and
re-export. Preserve IDs, links, scoped terms and leading zeroes. A deployed
rollback cannot reverse a data migration.

## Questions to test

1. Run the [fictional call task](problem-brief.md#how-we-will-judge-usefulness)
   without the demo. Record independent completion, prompts and errors. Can
   the participant explain why a motor term says nothing about the board?
2. Give two items service dates and reschedule one. Can the person find the
   next visit from the dashboard? Compare the timeline lookup with the
   new list. Record confusion between faults, visits and expiry dates.
3. Ask which identifiers a provider actually requested and what was hard to
   retrieve. Can the person distinguish the serial from the model? If entry effort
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
