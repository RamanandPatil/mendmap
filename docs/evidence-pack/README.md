# MendMap Codex Evidence Pack

- [Browser-only release candidate and rollback](browser-release.md)

This pack records the real project lifecycle. Add evidence as each stage happens;
do not reconstruct or invent it later.

**December 13, 2026.** [Eight-stage review](../project-review.md) ·
[Local verification](test-matrix.md#december-13-recheck) ·
[Release recheck](#release-recheck) · [Future roadmap](../roadmap.md)

The interview and mobile report describe individual experiences. Demo items,
documents and test households are fictional. Recorded test outcomes come from
the stated builds. Future work is listed separately from verified results.

## Maintenance history corrections

**December 19, 2026 · Local working tree after `f0f1515`.** The
[maintenance tests](../../src/maintenance.test.ts) cover tied completion
dates, a backdated entry becoming the latest, a replacement task with the
same name, stale submissions, invalid input and format 6 JSON round trips.
All 222 Vitest tests, lint and TypeScript passed.

The initial Edge run passed 91 tests and failed one focus assertion.
The locator matched both the history and dialog headings while the save
finished. The [browser test](../../tests/browser/acceptance.e2e.ts) now
targets the history heading by name.

The production build passed. All 92 Edge tests passed on rerun. Touch
WebKit passed 83 tests and skipped nine desktop file cases. After refining
the reminder preview, the five applicable WebKit maintenance tests passed
again. The tests covered a stale deletion in a sibling tab, cancellation
behind a Web Lock, keeping a paused schedule, selecting a recalculated
date and removing the final entry. Edge verified edits and deletion in
a [disposable connected file](../../tests/browser/file-backup.e2e.ts).

The fictional purifier shows [Edit](../screenshots/maintenance-correction.png)
and [Delete](../screenshots/maintenance-delete.png) at 320 CSS pixels.
Axe found no violations in the tested edit dialog or history. The existing
empty-dashboard arrow contrast check remained inconclusive. Physical
phones, screen readers and hosted CI were outside this local verification.

During review, Edge reproduced an unintended deletion when Enter was
pressed in the next due date field. Deletion now requires activating
**Delete completion**. The regression checks Enter in the date field,
keyboard confirmation on the button and pointer confirmation. After the
fix all six maintenance cases passed in Edge and five passed in touch
WebKit, which skipped the desktop file test. Lint, all 222 Vitest tests
and the production build also passed again.

## Maintenance completion history

**December 19, 2026 · Local working tree after `461bafb`.** The fictional
air purifier shows the [completion dialog at 320 CSS pixels](../screenshots/maintenance-done-mobile.png)
and [item history](../screenshots/maintenance-history.png). The
[browser workflow](../../tests/browser/acceptance.e2e.ts) checks cancellation,
focus for missing and future dates, a January 31 completion with a February 29
reminder, and an older entry that leaves that reminder alone. After removing
the schedule and reloading, both entries remained in date order.

Lint, TypeScript, the production build and 219 Vitest tests passed.
[Maintenance tests](../../src/maintenance.test.ts) cover format 5 migration,
stale submissions, invalid history, rename and removal, JSON round trips,
archived item recovery, notes-only differences and demo isolation.
All 90 Edge browser tests passed. The [connected-file test](../../tests/browser/file-backup.e2e.ts)
used a disposable origin-private file and checked its contents against
the stored household after saving a completion.

Touch WebKit passed 81 tests and skipped nine desktop file cases.
Both engines showed the completion in a sibling tab and warned that
replacing the household with a version 4 backup would remove it. Axe
reported no violations in maintenance history or reminders. The existing
empty-dashboard arrow contrast check remained inconclusive. Physical
devices, screen readers, hosted CI and publication were outside this run.

During review, an additional Edge and touch WebKit regression test opened
Mark done on February 29, 2028 and saved just after local midnight. The
latest allowed date advanced to March 1 while the selected date stayed
February 29 and the saved reminder matched the March 29 preview.

## Recurring maintenance

**December 19, 2026 · Local working tree after `0d0d8a4`.** The fictional
air purifier illustrates the [dashboard reminder](../screenshots/maintenance-dashboard.png),
[item schedule](../screenshots/maintenance-item.png) and
[320 CSS pixel editor](../screenshots/maintenance-mobile.png). In the
[browser workflow](../../tests/browser/acceptance.e2e.ts) a monthly task
completed on January 31, 2028 moved to February 29. Edge and touch WebKit
showed updates in a sibling tab, kept two schedules independent, preserved
the paused state through reload, and retained the remaining task after
editing the item. The repair list stayed unchanged.

An initial build stopped at an unclosed JSX expression in the restore
preview. After that correction a test accessed a verification result
without allowing for the storage error case. The assertion now checks
the expected result shape. [Maintenance tests](../../src/maintenance.test.ts)
cover calendar boundaries, invalid backups, migration, archive behavior
and demo isolation.

All 209 Vitest tests, lint, TypeScript checks and the production build
passed. Version 2, 3 and 4 files went through restore, scheduling,
missing-item recovery with a linked repair, and re-export. Stale edits
and removals were rejected. Edge passed 88 cases, including a
[connected-file check](../../tests/browser/file-backup.e2e.ts) with an
origin-private test file. Touch WebKit passed 79 and skipped nine desktop
file cases. Both engines warned before a version 4 replacement would remove
the remaining task. Axe found no violations in the maintenance reminders.
The existing empty-dashboard arrow contrast check was inconclusive.
Physical phones, screen readers, hosted CI and publication were outside
this local check.

During review, a task ID of `heading` could duplicate the maintenance
section's heading ID. Task links now use a separate prefix. Backup
validation also rejects line breaks in single-line task names so editing
cannot silently join lines. Notes still allow multiple lines. The revised
production build, lint and all 210 Vitest tests passed.

## Dashboard repair actions

**December 19, 2026 · Local working tree after `72ed651`.** In the
fictional demo, [Needs attention](../screenshots/repair-actions.png)
offered three actions per repair. The first 320 × 700 CSS pixel layout
placed Cancel near the bottom of the dialog. The revised
[completion form](../screenshots/repair-complete-mobile.png) fits both
buttons on one row at that size.

Lint, the production build and 183 Vitest tests passed. The
[dashboard tests](../../src/quickRepairs.test.tsx) covered scheduling an
open repair for today, retaining a recorded zero and its currency,
preserving the draft on a stale edit and isolating demo changes.

In a disposable Edge profile, a native household lock queued a date
change. Cancelling it preserved the household and the origin-private
backup file. The initial byte comparison used the backup as a baseline
for both and failed because exporting omitted the fixture's empty serial.
Comparing each to its own baseline confirmed both were unchanged.
Confirming completion then updated the file with the actual cost and
preserved the ticket's leading zeroes.

The first full run on each engine had three failures. Older visit and
midnight tests matched both the item link and the new View details link
by partial name. The [browser suite](../../tests/browser/acceptance.e2e.ts)
now matches the exact item name and separately exercises View details.

On rerun, Edge passed 86 cases. Touch-enabled WebKit passed 78 and
skipped eight desktop file cases. Both engines focused the selected
repair among two for the same item, rejected past and blank dates,
updated a sibling tab, kept an unsaved outcome after Escape and restored
the completed record on reload. Axe reported no violations in the
completion dialog with an invalid cost. Physical phones and screen
readers were not tested.

The December 19 review added visible ticket references to reminders and
the recorded service date to completion dialogs. With two scheduled
repairs sharing an item, issue and event date, confirming ticket 0022
left ticket 0021 unchanged. All 184 Vitest tests, lint and the production
build passed.

## Chromium browser checks

**December 19, 2026 · [PR #21](https://github.com/RamanandPatil/mendmap/pull/21).**
The [feature branch push](https://github.com/RamanandPatil/mendmap/actions/runs/50462955176)
passed the existing checks and skipped Chromium. On the
[draft PR run](https://github.com/RamanandPatil/mendmap/actions/runs/50463049847),
the checks passed and the Chromium job installed the browser, built the
app and ran the suite. All 85 existing cases passed. A temporary test
expected a deliberately incorrect dashboard title. That assertion failed
and the browser step exited with code 1, failing the job. The same probe
failed locally in Chromium. After removing it, the
[clean PR run](https://github.com/RamanandPatil/mendmap/actions/runs/50463394485)
passed both jobs. Chromium reported 85 passing cases in 52.6 seconds.

Local lint, 180 Vitest tests, the production build and all 85 local
Chromium cases passed. The
[workflow](../../.github/workflows/ci.yml) leaves publication manual.

## Browser type checking

**December 19, 2026 · Local working tree after `692b5b0`.** The resolved
[browser project](../../tsconfig.browser.json) included the Playwright
configuration and all five browser test files. A temporary TypeScript file
under `tests/browser/` assigned a string to a number. Both
`npm run typecheck:browser` and `npm run build` reported TS2322 and exited
with code 1. Vite did not start.

After removing the temporary file, both commands passed. Lint and all 180
Vitest tests passed. `npm run test:browser -- --list` discovered 85 tests
in five files. This check covered discovery only. Browser execution and
hosted CI were outside this local configuration check. During review,
`tsc -b --force --verbose` rebuilt the app, Node and browser projects.
`npm run typecheck:browser -- --force` also passed independently.

## Two repair quotes

**December 18, 2026 · Local working tree after `882eaef`.** In an isolated
Edge profile the [fictional comparison](../screenshots/two-quotes.png)
showed repair totals of INR 4,600 and INR 3,800 against INR 19,500 for
replacement. Quote B was INR 800 below A and INR 15,700 below replacement.
At [320 CSS pixels](../screenshots/two-quotes-mobile.png), 560, 760,
820 and 1,000, the document and all three groups fit without horizontal
scrolling. The first layout marked the product price required even for a
repair-only comparison. The revised layout allows that field to stay blank
when no replacement fees are entered. A downloaded JSON backup matched
browser storage byte for byte and contained no estimates or repair entries.

All 180 Vitest tests passed, including [checks](../../src/calculator.test.tsx)
for a tie at zero, a negative difference, currency changes, switching modes,
removal and re-adding the second quote. Lint, the browser acceptance
TypeScript check and the production build passed.

The [browser case](../../tests/browser/acceptance.e2e.ts) verified keyboard
entry, independent results after an invalid charge in either quote or a missing replacement,
clearing the draft on exit and unchanged household data. Axe reported no
violations on the two-quote calculator. In a separate Edge check at 320 CSS
pixels, simple quotes of KWD 999,999,999.999 and 999,999,999.998 differed
by KWD 0.001. Keyboard removal preserved A and the replacement price and
returned focus to the add button.

During review, filling the product price removed its required state even
with a delivery fee present. The revised check keeps the label and native
required state in sync until the last replacement fee is cleared. A
separate strict TypeScript check passed for the Playwright configuration
and all five browser test files.

The first Edge review run passed 84 cases and failed one backup test.
The [file test helper](../../tests/browser/file-backup.e2e.ts) reported
`NotReadableError` while polling a snapshot during automatic replacement.
The helper now takes a shared file lock through the read. The production
writer is unchanged. The affected case passed five consecutive Edge runs.

Edge passed 85 cases. Touch-enabled WebKit passed 77 and skipped eight
desktop file-writing cases. The empty dashboard arrow still had an
inconclusive axe contrast result. Physical phones and screen readers were
not tested.

## Itemized comparison

**December 18, 2026 · Local working tree after `3389197`.** In an isolated
Edge profile the [fictional example](../screenshots/itemized-comparison.png)
totaled INR 4,600 for repair and INR 19,500 for replacement. The estimated
upfront difference was INR 14,900. At 320 CSS pixels the first layout
wrapped only one subtotal. The [revised layout](../screenshots/itemized-comparison-mobile.png)
shows both amounts below their labels. A JSON download after leaving the
calculator matched browser storage byte for byte. It contained no estimate
and the sample item still had zero repair entries.

The [calculator tests](../../src/calculator.test.tsx) cover the six
currencies, missing amounts, zero, invalid entries, switching modes and
rechecking decimal precision on currency changes. A KWD example near
the per-field limit preserved a difference of −0.001. All 179 Vitest tests,
lint, the production build and a separate TypeScript check of the browser
acceptance suite passed.

The [browser test](../../tests/browser/acceptance.e2e.ts) used the keyboard
to select detailed mode and fill all six amounts. Clearing the product
price with fees present exposed a specific prompt linked to that field.
Restoring the price brought back the INR 14,900 difference. A negative installation
charge removed the result and exposed an error description. Clearing it
recalculated the difference as INR 13,900. Returning to the item and
reopening the calculator restored simple mode with the detailed draft
cleared. Axe reported no violations on the detailed calculator.

Edge passed 84 cases. Touch-enabled WebKit passed 76 and skipped eight
desktop file-writing cases. The empty dashboard arrow still had an
inconclusive axe contrast result. Physical phones, screen readers and
deployment were outside these checks.

## Household spending

**December 18, 2026 · Local working tree after `981b52e`.** In an isolated
Edge profile, five fictional items and twelve repair entries produced
INR 24,500.00 with two missing costs. The [desktop report](../screenshots/household-spending.png)
and [320 CSS pixel report](../screenshots/household-spending-mobile.png)
show the same order and amounts. The first narrow layout put some amounts
beside their item and others below. The revised layout stacks every amount
under its item at that width.

The [rule tests](../../src/spending.test.ts) cover identical item names,
different event and service years, missing costs, recorded zeroes, currency
ordering and archived items. The [demo check](../../src/App.test.tsx)
verifies that leaving the demo resets report settings and preserves the
saved household. All 170 Vitest tests, lint, the production build and a
separate TypeScript check of the browser acceptance suite passed.

The [browser workflow](../../tests/browser/acceptance.e2e.ts) checked
keyboard navigation, focus, year and archive filters, separate currency
totals, returning from an item, unchanged storage and recalculation after
an edit in another tab. Axe found no violations on the report. In a
separate Edge profile, a fictional household with 9,600 one-rupee repairs
across 2,000 items showed INR 9,600.00 and 2,000 rows after sorting. The
page stayed within 320 CSS pixels.

Edge passed 83 tests. Touch-enabled WebKit passed 75 and skipped eight
desktop file-writing cases. The existing empty dashboard arrow still had
an inconclusive axe contrast result. Physical phones, screen readers and
deployment were outside these checks.

The pre-merge review found that editing an item or opening its calculator
lost the route back to the report. Moving the last repair out of a selected
year could also broaden the results to all years. After both fixes, the
expanded browser test returned to the filtered report after calculator
use, edit cancellation and save. A date change in a sibling tab left the
selected year empty until the user chose All years. The full rerun passed
83 cases in Edge and 75 in touch-enabled WebKit with the same eight skips.

## Repair spending

**December 18, 2026 · Local working tree after `b77a256`.** The
[summary example](../screenshots/repair-spending.png) shows a fictional
dishwasher in Edge. Four entries with INR 3,500, INR 5,000, zero and a
blank produced INR 8,500.00 with three costs recorded and one missing.
I checked the empty state and the layout at 320 CSS pixels. After a
confirmed restore in a fresh Edge profile, the saved JSON matched the
download byte for byte and the same totals appeared. Clearing the INR
5,000 entry reduced spending to INR 3,500.00 with two missing amounts.

The [rule and workflow tests](../../src/history.test.tsx) check item
isolation, blank and zero amounts, mixed currencies, editing and exact
formatting at the 10,000-repair limit. The largest test total preserves
the last cent above the safe integer range for JavaScript numbers.

All 167 Vitest tests, lint, the production build and the separate browser
TypeScript check passed. The [browser workflows](../../tests/browser/acceptance.e2e.ts)
checked individual repair recovery, separate currency totals, calculator
isolation, a sibling edit followed by reload and reflow at 320 CSS pixels.
Edge passed 82 cases. Touch-enabled WebKit passed 74 and skipped eight
desktop file-writing cases. Axe found no violations in the spending
section. The decorative empty dashboard arrow still had an inconclusive
contrast result. Physical phones, screen readers and deployment were
outside these checks.

## Repair follow-up

**December 18, 2026 · Local working tree after `82adaf6`.** The
[dashboard example](../screenshots/repair-follow-up.png) shows two
fictional repairs in an isolated Edge profile. One scheduled date has
passed and one repair is open. The app leaves the outcome to the user.

The [tests](../../src/backup.test.tsx) cover format 3 migration without
assigning status, all four choices, invalid values, missing service dates,
removing status in a backup comparison and the local service day boundary.
All 165 Vitest tests, lint, production build and standalone TypeScript
checks for the two changed browser suites passed.

In a separate Edge check, a fresh profile restored the downloaded format 4
file with explicit confirmation. Storage matched the exported JSON byte
for byte. With the clock set to December 15 in India, one repair needed
attention and one was due that day. Reloading with the clock on December 16
showed both in Needs attention and no upcoming visits. Archiving the item
removed the section.

The [repair status workflow](../../tests/browser/acceptance.e2e.ts) passed
in Edge and touch-enabled WebKit. It checked missing-date focus, edits,
reload, a sibling dashboard and clearing status. The new section fit at
320 CSS pixels and axe found no violations there. The empty dashboard
arrow still had an inconclusive contrast result.

On December 18, Edge initially passed 80 tests and timed out after five
seconds waiting for the keyboard PDF file picker. Repeating the full
Edge suite alone on the same build passed all 81 without changing the
test. WebKit passed 73 and skipped eight desktop file-writing cases.
Physical phones, screen readers, deployment and rollback were untested.

## Document date recognition

**December 14, 2026 · Local working tree after `0350011`.** The
[review example](../screenshots/document-dates.png) shows a fictional PDF
in Edge. The reader offered `14 Dec 2026` as the purchase date and left
the ambiguous whole-item end date for manual entry. A separate fictional
PNG passed through the bundled OCR worker in Edge. The two date controls
contained `2026-12-14` and `2028-02-29` for `14 Dec 2026` and `29 Feb 2028`.

The [calendar tests](../../src/items.test.ts) cover English months,
numeric orders, leap years, invalid dates and strict stored values.
The [parser tests](../../src/documentSuggestions.test.ts) cover equivalent
dates, conflicting labels, private lines and other readable fields. All
162 Vitest tests, lint, the production build and a separate TypeScript
check of the document browser suite passed.

Both [date workflows](../../tests/browser/document-import.e2e.ts) passed
in Edge and touch-enabled WebKit. A keyboard selection applied a corrected
end date. The unchecked purchase date, printed text and file name stayed
out of storage and JSON export. An ambiguous purchase date and an invalid
leap day produced manual guidance. A seller and a subsequent clearer PDF
could still be used. Axe found no violations in the mixed review.

A separate Edit item check in Edge used 320 CSS pixels and English locales
for India, the UK and the US. All three skipped `03/04/2026`, kept the
existing purchase date and saved `14-12-2028` as `2028-12-14` through
reload. The dialog fit without horizontal scrolling.

The full browser runs passed 80 cases in Edge and 72 in touch-enabled
WebKit. WebKit skipped eight desktop file-writing cases. Axe still could
not determine the contrast of the decorative arrow on the empty dashboard.
These checks did not cover physical phones, screen readers or deployment.

## Joined document fields

**December 14, 2026 · Local working tree after `dba0fe6`.** The original
reader included a model label in a seller value and combined two warranty
terms. The [review example](../screenshots/document-fields.png) shows
the corrected results for fictional embedded PDF text in Edge. A separate
fictional PNG passed through the bundled OCR worker in an isolated Edge
profile. The review showed separate seller and model suggestions, kept
`0007-A`, showed one warning and omitted both conflicting terms.

The [parser tests](../../src/documentSuggestions.test.ts) cover aliases,
URLs and ports, conflicting values, paired terms, unrelated columns,
private lines and the per-line limit. A build initially failed because
the regular expression match array lacked a type annotation. After the
fix, the production build, all 133 Vitest tests, lint and the separate
TypeScript check of the document browser suite passed.

Both [focused browser cases](../../tests/browser/document-import.e2e.ts)
passed in Edge and touch-enabled WebKit. The two-column PDF yielded
independent suggestions. The typed brand survived. Conflicting, private
and unselected details stayed out of the saved item and JSON export.
The review fit 320 CSS pixels and axe reported no violations. With only
ambiguous terms, the file picker regained focus, the manual draft
remained intact and another file could be reviewed.

The full browser suites passed 78 cases in Edge and 70 in touch-enabled
WebKit. WebKit skipped eight desktop file-writing cases. The existing
decorative arrow on the empty dashboard still had an inconclusive axe
contrast result. Physical phones, screen readers and deployment were
outside these checks.

## Warranty document review

**December 14, 2026 · Local working tree after `cfff897`.** The
[numbered warranty review](../screenshots/warranty-review.png) shows a
fictional PDF in an isolated Edge profile. The initial lint run flagged
the numbering counter inside the React component. Moving the calculation
to a separate function cleared the warning. Lint, all 123 Vitest tests,
the production build and a separate TypeScript check of the document
browser suite passed.

The [review tests](../../src/DocumentImport.test.tsx) exercise independent
numbering, multiple blank selections, correction, deselection and reopening
the same file after cancellation. The [mixed PDF test](../../tests/browser/document-import.e2e.ts)
ran in Edge and touch-enabled WebKit. A seller and model appeared before
three warranty pairs. Clearing the selected second term blocked all
changes and focused the field with its error description. After correction,
the saved item and downloaded JSON contained the two selected pairs and
the manually entered model. The unselected third pair and original source
wording stayed out. The invalid dialog fit 320 CSS pixels with no axe
violations.

In a separate Edge check, a fictional receipt with two scalar fields
and ten component terms produced 30 uniquely labeled warranty controls.
Selecting only term 10 preserved a manually entered pair and appended
the tenth term with a blank scope.

Edge passed all 76 browser tests. Touch-enabled WebKit passed 68 and
skipped eight desktop file-writing cases. Both passed the text PDF,
photo and scanned PDF checks. Contrast for the decorative arrow on the
empty dashboard remained inconclusive. Physical phones, screen readers
and deployment were outside these checks.

## Individual repair recovery

**December 14, 2026 · Local working tree after `5677494`.** The
[repair confirmation](../screenshots/recover-repair.png) uses a fictional
household in an isolated Edge profile. All 120 Vitest tests, lint, the
production build and separate TypeScript checks for the four changed
browser suites passed.

The [repository tests](../../src/backup.test.tsx) check ID conflicts,
missing parents, renamed and archived items, unrelated changes in the
backup, the repair limit and export after recovery. The
[history tests](../../src/backupHistory.test.ts) exercise a changed
snapshot, failed snapshot creation, rollback after a failed household
write and a successful retry.

The first full runs failed two tests in both Edge and touch-enabled
WebKit. Giving the shared heading a tab index moved initial focus away
from **Cancel** in item recovery. Only the longer repair dialog now
focuses its heading. The demo test looked for a repair on the first
page of 18 differences. It now selects **Added** before opening the row.

In a separate 320 CSS pixel Edge check, a 128-character repair ID and
8,192-character issue and ticket fields fit without horizontal overflow.
A simulated quota error left the original household intact. Retrying in
the dialog recovered one repair. Both long fields and the recorded zero
cost survived reload.

On the rebuilt app, Edge passed all 75 browser tests. Touch-enabled
WebKit passed 67 and skipped eight desktop file-writing cases. Both
passed [cancellation under a held lock, sibling edits and timeline order](../../tests/browser/acceptance.e2e.ts),
[keyboard recovery from history](../../tests/browser/backup-history.e2e.ts)
and [missing parent, verification and demo isolation checks](../../tests/browser/verify-backup.e2e.ts).
Edge verified the [connected file](../../tests/browser/file-backup.e2e.ts)
kept the current item and received only the selected repair. The recovery
dialog fit 320 CSS pixels with no axe violations. The decorative arrow on
the empty dashboard still had an inconclusive contrast result. Physical
phones, screen readers and deployment were outside these checks.

## Selective item recovery

**December 13, 2026 · Local working tree after `62a272c`.** The
[confirmation](../screenshots/recover-item.png) shows fictional data in
an isolated Edge profile. Lint, all 116 Vitest tests and the production
build passed. A separate TypeScript check of the four changed browser
suites initially rejected the clipboard mock's window type. Using the
actual window type for the injected test function fixed the check.

The [repository tests](../../src/backup.test.tsx) cover same-name items,
cross-type ID collisions, archived items with linked repairs, mismatched
sources, failed saves and combined item, repair and byte limits. The
[history tests](../../src/backupHistory.test.ts) check changed preferences,
changed snapshot contents, snapshot failure and rollback on a failed write.

Edge passed all 71 browser tests. Touch-enabled WebKit passed 64 and
skipped seven desktop file-writing cases. Both passed [queued cancellation,
sibling edits and reload](../../tests/browser/acceptance.e2e.ts),
[keyboard recovery from history](../../tests/browser/backup-history.e2e.ts)
and [conflicts, read-only verification and demo isolation](../../tests/browser/verify-backup.e2e.ts).
Edge also verified the [connected file](../../tests/browser/file-backup.e2e.ts)
contained the combined household. The recovery dialog fit at 320 CSS pixels
and axe reported no violations. Contrast for the decorative arrow on the
empty dashboard remained inconclusive. Physical phones, screen readers
and deployment were outside this check.

## Detailed backup comparison

**December 13, 2026 · Local working tree after `237bc65`.** The
[expanded comparison](../screenshots/backup-differences.png) shows
fictional data in an isolated Edge preview. Lint, all 107 Vitest tests,
the production build and a separate TypeScript check of both changed
browser suites passed. The [unit tests](../../src/backup.test.tsx) cover
blank values, leading zeroes, archive status, paired warranty scopes and
terms, currencies and repairs moved between items with the same name.

The targeted run passed ten Edge cases and nine of ten touch-enabled
WebKit cases. The sibling edit test matched both the verification result
and the page count before the storage event arrived. Both status regions
now have accessible names and the test targets the verification result.

A fresh Edge profile verified a 1,819,174-byte version 2 file with 2,000
items and 8,000 repairs. The first two pages each rendered ten records.
The first item showed four linked repairs. Moving to the next page
removed the open field table. Local storage remained empty.

On the final build, Edge passed all 67 tests. Touch-enabled WebKit
passed 61 and skipped six desktop file-writing cases. Both passed the
[file and verification checks](../../tests/browser/verify-backup.e2e.ts)
and [keyboard snapshot review](../../tests/browser/backup-history.e2e.ts).
These covered filtering, paging, invalid input, cancellation, sibling
edits and hiding values again. The expanded verification dialog fit
320 CSS pixels with no axe violations. The empty dashboard's decorative
arrow still had an incomplete contrast result. Physical phones, screen
readers and deployment were outside this check.

## Backup verification

**December 13, 2026 · Local working tree after `c5c73f0`.** The
[verification dialog](../screenshots/verify-backup.png) shows fictional
data from an isolated Edge preview. The [backup tests](../../src/backup.test.tsx)
exercise versions 2 and 3, archived items, repair changes, invalid values,
unsupported formats, file read errors and blocked household storage.

The first build rejected property access on the two different verification
result types. Checking which result was returned fixed the type errors.
Lint, 105 Vitest tests, the production build and a separate TypeScript
check of both changed browser test files passed.

An additional isolated Edge check on a fresh profile verified a version 2
file of exactly 2,097,152 bytes. All 255 items and one repair appeared
only in the file, and localStorage remained empty. One additional byte
triggered the size limit without changing storage.

Edge passed 66 browser tests. Touch-enabled WebKit passed 60 and skipped
six desktop file-writing cases. Both passed the four
[verification workflows](../../tests/browser/verify-backup.e2e.ts).
Checks covered a downloaded file, equal counts with changed content,
missing repair parents, keyboard focus, retry, overlapping reads, demo
isolation, sibling edits and a separate restore preview. Verification
left the household and snapshot history unchanged. The comparison dialog
fit 320 CSS pixels with no axe violations. The empty dashboard's decorative
arrow still had an incomplete contrast result.

The [connected file check](../../tests/browser/file-backup.e2e.ts) in Edge
verified that choosing a different file for comparison preserved the
original file contents and connection metadata. It used a disposable
file and simulated picker and permission prompts. Physical devices,
screen readers and deployment remain unverified for this change.

## Backup history

**December 13, 2026 · Local working tree after `7e8571b`.** The
[history panel](../screenshots/backup-history.png) shows fictional
households and dates in an isolated Edge preview. The capture fit 320
CSS pixels without horizontal scrolling.

An initial lint run flagged component exports and effect handling. After
those changes, the first expanded unit run passed 101 of 102 tests.
A delayed preference read consumed the simulated storage failure intended
for the existing JSON export test. Loading the setting at subscription
time fixed the ordering without changing the export test. Lint, all 102
Vitest tests and the production build then passed. The
[repository checks](../../src/backupHistory.test.ts) cover missing
IndexedDB, invalid input, changed settings, cancellation and stale data.

In a separate isolated Edge check, five seeded snapshots were each
2,097,152 bytes. The preview detected changes to 255 items and restoring
the oldest copy preserved their leading-zero serials. After one payload
was deliberately damaged, its only action was **Delete**. Confirming
deletion left four readable copies.

The first complete browser run passed 62 Edge tests. Touch-enabled
WebKit passed 55, skipped six and timed out once during history setup.
The keyboard test sent Enter without waiting for the history button to
be enabled. The panel now says “Checking…” while reading its setting,
and the test waits for the enabled button. The
[new browser cases](../../tests/browser/backup-history.e2e.ts) also
passed a separate TypeScript check.

On the final build, Edge passed 62 tests and touch-enabled WebKit passed
56 with six desktop file-writing cases skipped. Both passed all five
history workflows, including keyboard review, download, cancellation,
reload, retention, demo isolation, deletion in a sibling tab and recovery
after simulated transaction and household write failures. The history
screen fit 320 CSS pixels with no axe violations. The empty dashboard's
decorative arrow still had an incomplete contrast result. Physical devices,
screen readers and deployment were outside this local check.

An isolated Edge check combined automatic backup with history. The first
comparison expected an empty serial field that the serializer omits. With
that expectation corrected, the connected file matched three fictional
items and two repairs, an empty replacement, then the recovered household.
Two snapshots remained after reload. The test used a disposable
origin-private file and simulated picker and permission responses.

## Sites version 7

**December 13, 2026, 08:06:03 UTC.** Sites confirmed publication at the
[existing public URL](https://mendmap.boxypaper32.chatgpt.site). The release
used [GitHub commit `cd7976e3c311ffd7ed7081746871b769e29ad72b`](https://github.com/RamanandPatil/mendmap/commit/cd7976e3c311ffd7ed7081746871b769e29ad72b)
after [push CI passed](https://github.com/RamanandPatil/mendmap/actions/runs/49078542573).
Sites source `4602746150d444a8b392d29d5ca4cd3c70d45f8a` matched all 88
tracked files plus the unchanged hosting manifest. Deployment
`appgdep_6b1e51e0b9308191b1a5031b4b00e85e` used saved version 7.

- The two clean builds used `npm ci` and `npm run build`. All 220 static
  files matched by path and SHA-256 across the tested build, Sites build
  and extracted archive. npm blocked the optional Tesseract funding script.
- Lint, 98 Vitest tests and 57 Edge tests passed. Touch-enabled WebKit
  passed 51 tests and skipped six desktop file-writing cases. The empty
  dashboard's decorative arrow still had an incomplete axe contrast result.
- The live homepage returned HTTP 200 with `index-wvOtSboT.js` and
  `index-pvkO_jck.css`. All eight files in `assets/` and six in
  `document-assets/ocr/` matched the tested SHA-256 hashes.
- All 21 selected live Edge checks passed in isolated profiles with fictional
  data. A queued edit in another tab invalidated an equal-sized restore
  preview. Reselecting the file showed updated counts, and the confirmed
  replacement survived reload. The empty-backup warning, cancellation,
  migration, storage recovery and billing-label checks passed. The restore
  screen fit 320 CSS pixels with no axe violations or incomplete results.

The desktop file picker and OS permission prompts were simulated locally.
Physical devices, screen readers and an actual rollback were not tested.

## Sites version 6

**December 13, 2026, 06:27:56 UTC.** Sites reported a successful public
deployment to [MendMap](https://mendmap.boxypaper32.chatgpt.site).
[GitHub commit `e40ef59ef5da1d989c1fd825675acfb4e8dfb2e1`](https://github.com/RamanandPatil/mendmap/commit/e40ef59ef5da1d989c1fd825675acfb4e8dfb2e1)
passed [push CI](https://github.com/RamanandPatil/mendmap/actions/runs/49076050865).
Sites source `0c3ca40f474344d14d93529ad57cb509c3d2c4cd` matched all
87 tracked files plus the original hosting manifest. Deployment
`appgdep_6b1e3ae047348191b311e34247968a67` used the saved version 6 archive.

- Fresh `npm ci` and `npm run build` runs produced identical SHA-256
  hashes for all 220 static files in the reference build, Sites build and
  extracted archive. npm blocked the optional Tesseract funding script.
- Lint and all 95 Vitest tests passed. Edge passed 56 browser tests.
  Touch-enabled WebKit passed 50 and skipped six desktop file-writing cases.
  Axe again left the decorative arrow contrast check incomplete.
- The public homepage returned HTTP 200. All eight files in `assets/`
  and six in `document-assets/ocr/` matched the reference hashes, including
  `index-DfrFvGGg.js` and `readDocument-DsTl4ukb.js`.
- All 18 selected live Edge tests passed in isolated profiles. They covered
  queued cancellation on Add, Edit, repair and restore, unsaved drafts,
  demo isolation, keyboard use, request copying and fallback, format 2
  migration and backup restoration, search, rescheduling, storage recovery,
  field limits, mixed payment labels and manual backup controls.

Older builds cannot read upgraded format 3 households. No separate
format 3 rollback build was verified. Native desktop picker and permission
prompts, physical phones and screen readers remain unverified for this release.

## Restore comparison

**December 13, 2026 · Local working tree after `e40ef59`.** The
[restore preview](../screenshots/restore-preview.png) uses fictional data
in an isolated Edge profile. Three items appear on each side, but one is
added, one is removed and one changes archive status. The first capture
showed an empty file chooser during review. It now retains the selected
filename until the choice is rejected, replaced or the screen closes.

The [backup tests](../../src/backup.test.tsx) cover duplicate names,
field and record order, version 2 normalization, serial numbers, scoped
terms, linked repairs and a second file with a missing parent. A failed
write retains the comparison for retry. Lint, all 98 Vitest tests and the
production build passed.

An additional in-memory check compared two validated 2 MiB snapshots,
each with 2,000 items and 8,500 repairs. Reversing both lists and changing
one archive flag, one repair ID and one repair link produced one changed
item and one added, one removed and one changed repair.

The rebuilt preview passed 57 Edge tests and 51 touch-enabled WebKit
tests. WebKit skipped six desktop file-writing cases. In both browsers,
the [restore workflow](../../tests/browser/acceptance.e2e.ts) queued a
sibling edit ahead of a replacement under a real Web Lock. The stale
preview closed, the chooser regained focus, and reselecting the same
file showed the new changes. Keyboard confirmation persisted after
reload. The restore view fit 320 CSS pixels and had no axe violations
or incomplete findings. The empty dashboard's decorative arrow contrast
check remains incomplete. Physical phones, screen readers and deployment
were outside this local check.

## Automatic file backup

**December 13, 2026 · Local working tree.** [Unit checks](../../src/fileBackup.test.ts)
covered a missing or damaged connection, wrong file extension and oversized
selection. Lint, build and all 95 Vitest tests passed on Windows with Node
26.14.0 and npm 12.2.3.

The [browser tests](../../tests/browser/file-backup.e2e.ts) supplied a
disposable origin-private file through a simulated picker in Edge. The
browser provided the actual file handle, writable stream, IndexedDB and
Web Locks. Permission prompts, denial, a change during staging and disk
failure were simulated. The [connected panel](../screenshots/automatic-backup.png)
was captured from a separate isolated Edge preview with fictional data.

The first targeted Edge run expected an empty serial field that the
serializer intentionally omits. The assertion now uses the export format.
The initial touch-enabled WebKit run could not exercise the simulated
picker path, including errors creating the test file. The six direct-write
cases now target Chromium. WebKit checks the manual fallback. The rebuilt
preview passed all 56 Edge tests (1.1 min). Touch-enabled WebKit passed 50
with six direct-write tests skipped (1.1 min). The pre-existing incomplete
axe contrast check on the empty dashboard's decorative arrow remains.

Edge checks included reload, sibling edits, repairs, archive, demo
isolation, cancellation, externally modified files, failure and retry,
disconnect, confirmed replacement and reconnect after clearing the test
profile's localStorage. The connected panel fit 320 CSS pixels with no
axe violations. Native desktop dialogs, persistent OS file permissions,
physical phones, screen readers and deployment remain unverified.

## Storage recovery

**December 13, 2026 · Local working tree.** The [storage tests](../../src/backup.test.tsx)
cover failed key enumeration and reads, invalid legacy fields, malformed
JSON, unsupported versions and missing repair parents. Retry, rejected saves
and rejected replacements preserved the stored text. Losing access during
export produced no download. A simulated quota error during replacement
kept the original household and allowed another confirmed attempt.

In [isolated browser tests](../../tests/browser/acceptance.e2e.ts), a
simulated denial of access to `localStorage` showed permission guidance.
Retry returned to the requested item after the denial was lifted. An
unreadable fictional record in a sibling tab triggered the other screen.
The [recovery steps](../screenshots/storage-recovery.png) opened by
keyboard. Restoring a fictional JSON file in a separate empty context
required confirmation. The item and linked repair survived reload and
the unreadable original stayed byte-for-byte unchanged.

Captured the screenshot in Edge. The lowest calculated text contrast
was 6.10:1 for retry feedback. Lint, build and 89 Vitest tests passed
on Windows with Node 26.14.0 and npm 12.2.3. The rebuilt preview passed
49/49 cases in Edge (1.2 min) and 49/49 in touch-enabled WebKit (1.4 min).
The expanded steps fit at 320 CSS pixels with no axe violations. The
existing incomplete contrast result on the empty dashboard's decorative
arrow remains. Real browser permission changes, physical phones, screen
reader speech and deployment were untested.

## Form limits

**December 13, 2026 · Local working tree.** The [rule tests](../../src/items.test.ts)
cover 8,192 and 8,193 UTF-16 units, including a two-unit symbol, and
100 and 101 filled rows. The [form test](../../src/App.test.tsx) checks
that deleting an earlier blank row keeps the error on the correct term.
Submitting opens **More details** and focuses that term. Only the
corrected draft requests a lock. [Backup tests](../../src/backup.test.tsx)
reject an oversized scope, repair outcome or warranty list and verify
that the original household stays intact.

Captured the [support note warning](../screenshots/field-limit.png)
with fictional text in an isolated Edge profile. The note had focus and
local storage remained empty. The warning's calculated contrast against
the form background is 8.40:1. Lint, the build and all 81 Vitest tests
passed on Windows with Node 26.14.0 and npm 12.2.3.

The rebuilt preview passed 47/47 tests in Edge and 47/47 in touch-enabled
WebKit (1.0 min each). The [browser tests](../../tests/browser/acceptance.e2e.ts)
verified focus and accessible descriptions, no queued write while a lock
was held, successful correction and reload, and row 102 after a blank row
101. The [document test](../../tests/browser/document-import.e2e.ts) applied
an edited 8,193-unit term without clipping and saved the corrected pair.
Both item and repair warnings fit at 320 CSS pixels with no axe violations.
The existing incomplete contrast check on the empty dashboard's decorative
arrow remains. Physical phones, screen readers and deployment were untested.

## Unsaved changes

**December 13, 2026 · Local working tree.** The [form tests](../../src/App.test.tsx)
check that reverted edits and blank warranty rows let users leave freely.
A simulated quota failure keeps the warning active until a successful retry.
The [navigation tests](../../tests/browser/acceptance.e2e.ts) exercise
Back and Forward, keyboard focus, Escape, removed warranty terms, Cancel,
demo exit, archive and a new repair while archive waits for a Web Lock.
The [import case](../../tests/browser/document-import.e2e.ts) applies a
model number without typing, keeps it through the warning, then clears it.

The first full run exposed a second prompt after canceling queued Add
and Edit saves. The abort handler had resumed draft checking before the
hash change. Now only a failed save resumes editing. Cancel keeps the
waiting request aborted as the form closes. Both engines initially passed
41 of 43 cases.

After the fix, lint, build and all 75 Vitest tests passed on Windows with
Node 26.14.0 and npm 12.2.3. The production preview passed 43/43 cases
in Edge (1.2 min) and 43/43 in touch-enabled WebKit (1.4 min). The dialog
fit at 320 CSS pixels and axe found no violations. The empty dashboard's
decorative arrow still has an incomplete automated contrast result.

The [dialog screenshot](../screenshots/unsaved-changes.png) comes from
the rebuilt preview in an isolated Edge profile. **Keep editing** has
initial focus and local storage was empty. The lowest calculated text
contrast in the dialog is 6.10:1 for the explanatory text. Edge showed
a native tab-close warning and dismissing it kept the draft. Touch-enabled
WebKit used a synthetic `beforeunload` event to check the app's response.
Browser prompts can be suppressed. Physical phones, screen reader speech
and live deployment remain unverified.

## Repair request drafts

**December 13, 2026 · Local working tree.** Captured the [item page](../screenshots/repair-summary-serial.png)
and [request dialog](../screenshots/repair-request.png) from the local
production build in an isolated Edge profile. The fictional message uses
the washer name, brand, model, purchase date and a selected issue. The
serial and part numbers remain unchecked.

[UI tests](../../src/RepairRequest.test.tsx) covered a name-only item,
empty text and recovery, selecting only the current item's issues, switching
repairs, removing sensitive details, resetting edits and retrying after
clipboard denial. [Browser checks](../../tests/browser/acceptance.e2e.ts)
verified keyboard selection, exact edited text passed to a simulated
clipboard, manual text selection when the API was unavailable, Escape and
Close focus return, draft disposal, unchanged storage after reload and a
serial edited in a sibling tab while the dialog was open.

On Windows with Node 26.14.0 and npm 12.2.3, lint, build and all 74 Vitest
tests passed. The production preview passed 36/36 cases in Edge (56.8 s)
and 36/36 in touch-enabled WebKit (1.0 min). The dialog fit 320 CSS pixels
and axe found no violations. The existing incomplete decorative arrow
contrast result on the empty dashboard remains. No real clipboard contents
were changed. Device clipboard permissions, pasting into another app,
physical phone use, screen reader speech and live deployment remain untested.

## Collection search

**December 13, 2026 · Local working tree.** The [demo screenshot](../screenshots/collection-search.png)
shows the active washer and archived fan found by searching for Fernworks.
The two date panels still include other items. Checked this example in a
fresh Edge profile at 1280 and 320 CSS pixels.

The [UI tests](../../src/App.test.tsx) covered partial matches in all five
fields, case, leading zeroes, whitespace, no matches, demo isolation and
unchanged date panels. An initial test counted a collapsed archive link
in jsdom. It now checks the active count and the native disclosure state.
The [browser tests](../../tests/browser/acceptance.e2e.ts) covered duplicate
names, accessible link descriptions, archived-only results, keyboard focus
after Clear, navigation and an edit in another tab.

With 2,000 fictional items already rendered, filling a serial query and
verifying the single matching link took 69 ms in Edge and 449 ms in
touch-enabled WebKit. Each value is one desktop observation including
Playwright overhead. Clearing the query restored all 2,000 items.

On Windows with Node 26.14.0 and npm 12.2.3, lint, build and all 71 Vitest
tests passed. The local production build passed 34/34 cases in Edge (47.5 s)
and 34/34 in touch-enabled WebKit (50.7 s). Search results fit 320 CSS pixels
and axe found no violations. The earlier incomplete contrast result for
the empty dashboard arrow remains. No handset, screen reader or live
deployment was tested.

## Serial numbers

**December 13, 2026 · Local working tree.** The approved manual field
appears after Model number on Add and Edit. The [updated repair summary](../screenshots/repair-summary-serial.png)
shows the fictional washer's model `007-FW`, serial `00073-AX-9281` and part
`DG-003`. Captured from the local production preview in a fresh Edge profile.
The earlier [summary](../screenshots/repair-summary.png) remains available.

The [migration tests](../../src/backup.test.tsx) exposed a false conflict
when saving another item upgraded a version 1 household. The same blank
serial appeared at different positions in the two JSON snapshots. The
comparison now uses the same serialization as storage and export. The
regression passed, and a real serial change still blocked stale edits and
restore previews. A simulated quota failure left version 2 intact for retry.
An exact 2 MiB version 2 backup remained 2 MiB after conversion. Tests also
covered legacy terms, archived items, linked repairs, leading zeroes, clearing
the field, invalid values and re-export after restore.

On Windows with Node 26.14.0 and npm 12.2.3, lint, build and all 69 Vitest
tests passed. The rebuilt preview passed 32/32 [browser cases](../../tests/browser/acceptance.e2e.ts)
in Edge (57.8 s) and 32/32 in touch-enabled WebKit (1.0 min). Both checked
keyboard entry, reload, sibling tabs, an unchanged version 2 record before
save, export and confirmed replacement from each backup format. A [PDF case](../../tests/browser/document-import.e2e.ts)
preserved a typed serial and excluded the printed serial from suggestions,
storage and export. The 320 px and axe checks passed with the same incomplete
decorative arrow contrast result described below.

No physical phone, screen reader, deployment or rollback was tested. Older
builds cannot read household format 3. The [release checklist](../deployment.md#next-release)
includes a compatible rollback check.

## Saved service visits

**December 13, 2026 · Local working tree after item save cancellation.**
The [dashboard tests](../../src/App.test.tsx) first failed because the saved
household lacked the visits panel. After adding it, one assertion still
expected an empty collection despite the new oven fixture. The test now
compares the full saved household before and after demo edits.

The [browser exercise](../../tests/browser/acceptance.e2e.ts) used a fictional
dryer due tomorrow and washer due in two days. Opening the washer by keyboard
and changing its service date to today moved it first in both tabs. Archiving
hid it, returning it restored the visit, and clearing its date left only the
dryer after reload. A separate case advanced past local leap-day midnight
in Asia/Kolkata. That day's visit disappeared while UTC was still February 29.

On Windows with Node 26.14.0 and npm 12.2.3, all 59 Vitest tests, lint and
the production build passed. Edge first passed 30/31 with a five-second
file chooser timeout in the keyboard PDF case. Touch-enabled WebKit passed
31/31. The final build passed 31/31 in Edge (49.5 s) and 31/31 in touch-enabled
WebKit (50.1 s), including the unchanged PDF case. The timeout cause is unknown.

The populated visits panel fit 320 CSS pixels and its axe scan found no
violations. The existing incomplete contrast check for the empty dashboard
arrow remains [documented below](#item-save-cancellation). These automated
checks did not include a participant, physical phone, screen reader or
live deployment.

## Item save cancellation

**December 13, 2026 · Local follow-up to `d7a63f8`.** The [main CI run](https://github.com/RamanandPatil/mendmap/actions/runs/49019297076)
passed after the three review fixes merged. Sites still showed a successful
public version 3 deployment and the same archive hash on undeployed version 4.
Neither includes this follow-up.

Before the change, two new [browser cases](../../tests/browser/acceptance.e2e.ts)
failed in Edge. A sibling tab held the household lock. After Save item,
keyboard Cancel and release of the lock, Add had created an unwanted item
and Edit had renamed the original. The first sandboxed launch exited before
testing. After stopping its leftover preview, the isolated Edge run outside
the sandbox reproduced both writes.

With the fix, the tests checked the pending status and 320 px reflow, canceled
each request, opened a new draft and released the lock. Reloading the sibling
tab showed the original household unchanged. The second draft survived and
saved once. The sibling tab saw that save and the linked repair survived reload.

On Windows with Node 26.14.0 and npm 12.2.3, lint and production build passed,
as did all 58 Vitest tests. The rebuilt preview passed 30/30 cases in Edge
(42.4 s) and 30/30 in touch-enabled WebKit (43.0 s). Axe reported no violations
in the eight scanned views. The empty dashboard arrow still returned an
incomplete contrast check. Stylesheet contrast was 8.71:1 for the arrow
and 10.50:1 for the pending message. No physical phone, screen reader,
clean checkout or live deployment was tested for this change.

## Release recheck

**December 13, 2026 · Read-only checks.** GitHub main at
[`e49ff96`](https://github.com/RamanandPatil/mendmap/commit/e49ff965e93bf41a7795f38cd02e083dd1b3bda2)
includes the merge of PR #2. Compared with the version 3 release inputs at
`9c59900`, only the workflow and three Markdown files changed. The
[main push](https://github.com/RamanandPatil/mendmap/actions/runs/49007470444)
passed every job step, including **Prepare ChatGPT Sites release instructions**.
This resolves the pending hosted step in the December 12 [Automate entry](#automate).
That run predates the three local fixes.

| Target | Observed |
| --- | --- |
| [Public site](https://mendmap.boxypaper32.chatgpt.site) | Sites lists public access. Version 3, source `952da3f3da17c4e6aa9c7e35cf2b75417ecc89b2`, has a successful deployment. HTTP 200. The HTML referenced `index-DsFy-5xn.js` and `index-BVqDyS5Y.css`. |
| Saved version 4 | Source `8dbff7d610b1a17351e533f959faa42e76469f57`. No deployment ID. Versions 3 and 4 report the same archive hash, `sha256:e48fec3057e43e9b5b47f004896833a3ba41df87e441b7ee67783a968ca0e81d`. |
| Public files before edits | SHA-256 matched the original local build for all eight files under `assets/`, six under `document-assets/ocr/` and OpenJPEG WASM. Sandbox DNS initially blocked the check. A permitted retry with a corrected PowerShell variable completed the comparison. |
| Local working tree | [Three reproduced defects and fixes](../project-review.md#findings-and-fixes). The [new bundle](test-matrix.md#december-13-recheck) has a different entry script and reader. No push, Sites sync, version save, deployment, or workflow change in this review. |

The public check covered hosting metadata and assets. The last live
interactive walkthrough remains the [December 12 Ship run](#ship).
Today's browser cases ran on loopback. No handset or screen reader was
used in this recheck.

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

**December 13.** The [project review](../project-review.md) covers the full
checkout at `e49ff96` and the owner-approved local fixes. See the
[test matrix](test-matrix.md#december-13-recheck) for failures before the
changes and results on the rebuilt candidate.

On December 11, Codex reviewed the app and tests against `0da4476`. The owner
reported completing TalkBack and mobile feature testing on the public site and
requested a PR for the fixes. The review report lists findings by severity,
prior issue dispositions, and verification of the review build. The session
identified Codex as GPT-6-based. The exact variant and reasoning effort were
not recorded. [Review report](../review.md) · [Draft PR #1](https://github.com/RamanandPatil/mendmap/pull/1)

## Document

**December 13.** The [README](../../README.md#why-mendmap) explains the
product name through the workflow. The [plan](../plan.md#delivery-against-the-plan)
separates delivered milestones from remaining validation. The [roadmap](../roadmap.md)
records proposed changes and acceptance criteria. Rechecked all five existing
screenshots against UI labels and fictional data. No new screenshots were taken.

### 2026-12-12 · Current checkout and deployment guide

Codex inspected the tracked source at `4f8d974`, package scripts, lockfile,
Vite asset paths, Playwright configuration and earlier review evidence.
This stage changes documentation and adds screenshots. Application code,
dependencies and the published site were left unchanged.

- The [README](../../README.md) walks through a service call, saving an
  incomplete item, reviewing document fields, comparing costs and moving
  a household between origins. It includes setup, tests, deployment and limits.
- [AGENTS.md](../../AGENTS.md) records conventions, required checks,
  accessibility expectations and privacy boundaries for Codex.
- The [architecture](../architecture.md) traces routes, drafts, the version 2
  collection, migration, Web Locks, backup replacement and on-device reading.
- The [verification matrix](test-matrix.md#document-stage-verification)
  records 57 passing Vitest cases and 25 passing cases in each browser.
  Earlier failures and the owner's handset report remain dated separately.

**Screenshot provenance.** Playwright captured the local production preview
in a fresh desktop Edge profile at 1200 × 950 CSS pixels, en-US, Asia/Kolkata.
The [full dashboard](../screenshots/dashboard.png), [repair summary](../screenshots/repair-summary.png),
[timeline](../screenshots/repair-timeline.png) and [comparison](../screenshots/comparison.png)
use the built-in demo and its Laundry washer. The comparison uses USD 80
and USD 300. The [review dialog](../screenshots/document-review.png) uses
the [fictional PNG](../../tests/browser/fixtures/fictional-phone-receipt.png)
with the seller selected and a typed model left unchanged. Only the
dashboard is a full-page capture. The other images show the relevant panel.

**Release boundary.** A read-only Sites check confirmed public access and
a successful publication for version 2, Sites source `fde69e4`, at
[MendMap](https://mendmap.boxypaper32.chatgpt.site). That December 11 build
predates the [review fixes](../review.md). The Document stage verified the
new local build. It did not publish it or repeat a physical-phone test.

Codex used repository inspection, local commands, Playwright, screenshot
inspection and read-only Sites metadata. The session identified Codex as
GPT-6-based. The exact variant and reasoning effort were not recorded.

### 2026-12-09 · Week 1 usage

Codex updated the project README with the manual workflow, local storage
behavior, check commands, and remaining milestones. [Project README](../../README.md)

## Ship

### 2026-12-12 · Published and verified

After the owner approved publication, Codex pushed the reviewed changes to
[GitHub](https://github.com/RamanandPatil/mendmap) and deployed
[MendMap on ChatGPT Sites](https://mendmap.boxypaper32.chatgpt.site)
at the existing public origin. No access policy, automation, database
or DNS changes were made. [Deployment checklist](../deployment.md)

| UTC | Observation |
| --- | --- |
| 15:54:59 | Anonymous GitHub checks confirmed public `main` at [9c599004f1361e5fbea687641663c279d1a84dfd](https://github.com/RamanandPatil/mendmap/commit/9c599004f1361e5fbea687641663c279d1a84dfd). All 66 file paths and blob hashes matched the release commit. The repository, README, evidence index, checklist and five screenshots returned HTTP 200. This commit identifies the release inputs before the verification notes were added. |
| 15:57:35 | Sites reported a successful public deployment of version **3**, source `952da3f3da17c4e6aa9c7e35cf2b75417ecc89b2`. The homepage returned HTTP 200 with `index-DsFy-5xn.js`. All 15 sampled asset hashes matched, including all eight files in `assets/`, all six OCR files and OpenJPEG WASM. |
| 15:58:35 | The served HTML hash differed. Removing the single inline Cloudflare challenge script from the response reproduced the built HTML exactly. No changes were made to the site to perform this comparison. |
| 15:59:44 | A fresh headless Edge profile completed the live walkthrough at 320 CSS pixels with reduced motion. No failed requests, HTTP errors or page errors were observed on the final run. |

**Build identity.** The isolated Sites checkout contained the 66 matching
source files plus its existing hosting manifest. The Sites install reported
zero known vulnerabilities for the 133 packages audited. The production
rebuild matched all 220 reviewed static file hashes before publication.
The archive contained those files and the manifest. GitHub and Sites use
separate commit histories. Version 2 remains the previous release.

**Live walkthrough.** The demo washer showed `007-FW`, ten years for the
motor and one for the control board, with a generic item tab title.
Keyboard navigation reached Add item, focused the missing name on submit
and saved a fictional name-only item. Reload kept it with status Unknown.
On Edit, canceling a fictional text PDF preserved `009-KEEP`. Reviewing the
PNG and applying only the seller saved Fictional Market with the typed model.
A sibling tab reflected the edit. Entering the demo hid the saved item and
exiting brought it back. The downloaded JSON contained the selected details.
Both backup counts showed one item and zero repairs. Cancel preserved the
item. The checked dashboard, detail, form and restore views fit 320 px.

**Network checks and limits.** The first two live runs completed the
functional steps but failed a request assertion. It counted host traffic
and Edge's internal download UI as app requests. The final run separated
browser-internal URLs, the host's same-origin Cloudflare challenge (two GETs
and one POST), and 18 other same-origin GETs without bodies. No tested
fictional markers were visible in the inspected web requests. This check
does not establish the contents of opaque host traffic. The earlier local
tests cover the app bundle in isolation. Physical phone and TalkBack checks
were not repeated on version 3. The earlier owner report remains separate.

### 2026-12-12 · Public baseline and local release candidate

| Target | Verified before publishing changes |
| --- | --- |
| [GitHub repository](https://github.com/RamanandPatil/mendmap) | Public, anonymous HTTP 200. [PR #1](https://github.com/RamanandPatil/mendmap/pull/1) merged into [main at d5683b9](https://github.com/RamanandPatil/mendmap/commit/d5683b94dc3b9bfc8dc65eb7d483783debea338e). Its tree `51602a01240319dda1a4905e3346ee5033c4a01a` matches local `4f8d974`. The pending docs, screenshots and ignore rules are outside that commit. |
| [Live MendMap](https://mendmap.boxypaper32.chatgpt.site) | Sites reported public access and a successful version 2 publication from `fde69e44830809372fe9d39fc0efe7cdc397d6d0`. Anonymous HTTPS returned 200 for the homepage and its `index-Dk8CEBm1.js` script. This is the older release. |
| Local production build | 220 files, 20,178,678 bytes. The entry script `assets/index-DsFy-5xn.js` has SHA-256 `aa785b9755abf048e05aeea25a300bc99b154000a0c5a8329de92b19697b3d6a`. All file hashes matched the workspace build and the local static ZIP. |

**Reproduction.** Copied the tracked working files and fictional screenshots
to an empty directory without existing dependencies, build output, Git or
hosting configuration. Windows, Node 26.14.0, npm 12.2.3. Sandbox DNS blocked
the initial install. The permitted retry of `npm ci --no-audit --no-fund --prefer-offline`
installed 132 packages from the lockfile. npm blocked Tesseract's optional
OpenCollective postinstall. OCR passed without it. No npm advisory audit ran.

| Clean directory check | Result |
| --- | --- |
| `npm test` | 57/57 passed in seven files. |
| `npm run lint` and `npm run build` | Oxlint, TypeScript and Vite passed. |
| `npm run test:browser` | The sandboxed Edge launch failed and its preview stalled. After stopping that test process, Edge passed 25/25 in 30.7 s with browser permissions. |
| `MENDMAP_BROWSER=webkit` with the same command | Touch-enabled WebKit passed 25/25 in 35.6 s. |

Playwright used isolated profiles at 320 CSS pixels, with native Web Locks,
reload, sibling tabs, delayed saves, keyboard navigation, backup and on-device
PDF/OCR checks. WebKit axe again left the decorative arrow's contrast
incomplete. See the [earlier manual assessment](../review.md#earlier-issues).
No new physical phone or screen-reader run took place. The prior
[owner report](test-matrix.md#physical-phone-verification) covers the older site.

**Privacy review.** Inspected the [in-memory demo](../../src/demo.ts), ten
fictional items, six repairs, document fixtures and all five screenshots.
Contacts use [reserved .invalid domains](https://www.iana.org/domains/root/db/invalid.html)
and a [fictional 555 number](https://www.nanpa.com/numbering/555-line-numbers).
Checked paths, PNG metadata, the proposed files, 148 distinct file blobs
and commit messages through local `4f8d974`, and the static output for common
credential patterns, local paths, email addresses and household exports.
Four apparent key matches were substrings of encoded data in unchanged
Tesseract and PDF.js dependency files. No credentials or real household
records were identified in the reviewed content. Pattern checks have limits.
Git author metadata is publicly readable. The anonymized interview and
owner observations are real research evidence and stay outside the build.

**Before approval.** This initial check left the repository and site
unchanged. The published results above were recorded separately after
the owner approved the release.

Codex used Git and filesystem inspection, npm, Playwright, image review,
checksums, read-only GitHub and Sites metadata and anonymous HTTP requests.
The session identified GPT-6-based Codex. The exact variant and reasoning
effort were unavailable.

## Automate

The [December 13 recheck](#release-recheck) adds the hosted main result to
the branch and PR evidence below.

### 2026-12-12 · GitHub Actions checks

The [CI workflow](../../.github/workflows/ci.yml) defines one GitHub-hosted
`ubuntu-latest` job with Node.js 26 for pushes and pull requests. It requests
only `contents: read`, disables credential persistence during checkout and
requires no repository secrets. [Workflow scope](../../README.md#continuous-integration)

**Local verification.** Actionlint 1.7.11 passed with no findings. Both
`actions/checkout@v6` and `actions/setup-node@v6` returned HTTP 200 for their
`action.yml` files and declared the inputs used here. Codex ran the commands
below with `CI=true` in a fresh archive of `2178709` plus the workflow and
documentation changes on Windows with Node.js 26.14.0 and npm 12.2.3.

| Command | Result |
| --- | --- |
| `npm ci` | Installed 132 packages from the lockfile. npm blocked Tesseract's optional OpenCollective postinstall. |
| `npm run lint` | Oxlint passed. |
| `npm test` | Vitest passed 57 of 57 tests across seven files. |
| `npm run build` | TypeScript project checks passed, then Vite produced 220 files in `dist/`. |

The sandbox initially blocked npm registry DNS. With registry access the
install succeeded, but Oxlint skipped the first copy under the ignored
`test-results/` directory. The results above come from the complete rerun
in a temporary directory outside the repository.

**ChatGPT Sites.** For a push to `main`, the final step checks for nonempty
HTML, OpenJPEG WASM, OCR worker and English language files. It writes the
commit SHA and a [publishing checklist](../deployment.md#publish-to-chatgpt-sites)
link to the run summary. In Git Bash with simulated GitHub variables, the
fresh build produced the expected commit-specific URL. The heading was
verified locally. A copy missing `eng.traineddata.gz` failed before writing
the summary.

Read-only Sites metadata confirmed the existing public MendMap URL and
latest version 3. The available Sites tools expose no GitHub deploy webhook
for this public Site. An authorized publisher must sync the reviewed source
to Sites, save a version and deploy it separately.

**Hosted verification.** After the owner requested a pull request, Codex
pushed `a2c7b96` to `codex/automate-ci` and opened [draft PR #2](https://github.com/RamanandPatil/mendmap/pull/2).
The [branch push](https://github.com/RamanandPatil/mendmap/actions/runs/49006577264)
and [pull request](https://github.com/RamanandPatil/mendmap/actions/runs/49006641125)
both passed on GitHub-hosted Ubuntu. Each job completed checkout, Node setup,
installation, lint, tests, type checks and the production build.

**Limits.** Both runs skipped the Sites instructions as expected. That step
has only been tested locally pending a push to `main`. No Site version was
saved or deployed. Playwright, physical device and screen-reader checks were
not repeated for these workflow and documentation changes.

The session identified Codex as GPT-6-based. The exact model variant and
reasoning effort were unavailable.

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
