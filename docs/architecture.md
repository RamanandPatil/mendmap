# MendMap architecture

## Public static build

The root entry renders App without an account adapter. Deploy only the
root build output at the site origin. Vite skips the general public
directory to exclude template assets and accidental loose files. The
document readers use explicit local build targets. The page embeds its
icon and requests no referrer when following links. The static build
needs no hosted credentials or API route. Preserve the exact HTTPS origin
to keep the browser storage namespace. A different address requires a
user-managed backup transfer.

MendMap is a static React and TypeScript app built with Vite. A household
belongs to one browser profile and origin. Loading the page and document
reader requires static assets. Reading and writing household records requires
no application server. [Product decisions](plan.md) · [Deployment](../README.md#deployment)

This describes the working tree. The December 13 [review fixes](project-review.md#findings-and-fixes)
are on `main`. [Item save cancellation](evidence-pack/README.md#item-save-cancellation),
[saved service visits](evidence-pack/README.md#saved-service-visits),
[serial numbers](evidence-pack/README.md#serial-numbers),
[collection search](evidence-pack/README.md#collection-search),
[repair request drafts](evidence-pack/README.md#repair-request-drafts),
[unsaved changes](evidence-pack/README.md#unsaved-changes),
[form limits](evidence-pack/README.md#form-limits),
[storage recovery guidance](evidence-pack/README.md#storage-recovery) and
[automatic file backup](evidence-pack/README.md#automatic-file-backup) merged at
`e40ef59`. The [restore comparison](evidence-pack/README.md#restore-comparison)
shipped in [Sites version 7](evidence-pack/README.md#sites-version-7) and keeps household format 3.

## Screens and state

[App.tsx](../src/App.tsx) owns the active household, current hash, loaded
collection, local day and navigation notices. [Shell](../src/Shell.tsx) and
[Link](../src/Link.tsx) supply the page frame, skip link and keyboard-reachable
links. Plain CSS controls reflow. Hash changes focus the new page heading.
Item detail uses a generic tab title while the heading identifies the item.

| Route | Responsibility |
| --- | --- |
| Empty hash or `#home` | Sort items by name. Search active and archived items in separate groups. List upcoming service visits and whole-item end dates independently, soonest first. |
| `#add`, `#edit/<id>` | [ItemForm](../src/ItemForm.tsx) holds a manual draft and the original edit snapshot. [WarrantyFields](../src/WarrantyFields.tsx) manages repeatable rows. Document review can fill this same form. |
| `#item/<id>` | Show contacts, identifiers, purchase facts and warranty details. [Timeline](../src/Timeline.tsx) and the request dialog receive the same item-specific repairs, newest event first. Archive changes the item's flag. |
| `#item/<id>/repair/<repairId>` | Open the same item and focus the requested repair heading in its timeline. Fall back to the item heading if the repair is missing or belongs to another item. |
| `#item/<id>/maintenance/<taskId>` | Focus the selected schedule under its item. An absent task falls back to the item heading. |
| `#compare/<id>` | [Calculator](../src/Calculator.tsx) owns the simple amounts, detailed charges, mode and shared currency. Closing the view discards them. |
| `#spending` | [SpendingReport](../src/SpendingReport.tsx) shows household totals and item links. `#item/<id>/spending` opens the usual detail page with a link back to the report. |
| `#backup` | [BackupPage](../src/BackupPage.tsx) owns the selected collection, preview snapshot and confirmation state. |

[DemoStorage](../src/demo.ts) implements the Storage interface using an
in-memory map. Entering the demo seeds nine active items, one archived item
and six repairs relative to the local day. Demo writes bypass browser locks and
affect only this map. Reload drops it. Exit reads the saved household again.

The dashboard receives items and repairs from the same household. For both
households, [dashboardRepairs](../src/repairs.ts) matches repairs to active
items by ID. Open repairs and Scheduled visits past their local service day
appear in Needs attention, oldest first by event date and service date
respectively. Scheduled and unmarked visits dated today or later appear
in Upcoming repairs, soonest first. Completed and Cancelled stay in the
timeline. Each reminder links to its item. The
dashboard derives both lists on render, so edits, archive changes, storage
events and the local day refresh need no separate schedule or stored copy.
Event dates still order the timeline. Only the demo adds relative labels
to warranty dates.

Dashboard dialogs use the [repair editor](../src/Timeline.tsx), capturing
the selected repair when opened. Fields outside the action come from that
snapshot. Rescheduling sets Scheduled and checks the new service date
against the local day at submission. The full editor still accepts past
service dates. Completion sets Completed and allows changes to the outcome,
cost and currency. Both actions use the existing draft guard and
`saveRepair` with the original record for stale edit detection. The app
refreshes the lists and spending after a successful save. When an action
removes its own trigger, the confirmation receives focus.

`ItemCollection` in App.tsx owns the query. [searchItems](../src/items.ts)
matches a trimmed, case-insensitive substring within the name, brand, model,
serial or part number. It preserves the order and IDs of matching items.
Only the collection uses these results. A storage event refreshes the matches
for the current query. Leaving the dashboard or switching household unmounts
the search component. The app keeps the query out of URLs, storage and backups.

The app listens for hash and storage changes. It reads again immediately
after subscribing so a change between initial load and subscription is visible.
A queued write can finish after navigation. Its completion refreshes only the
originating household, and redirects only if the same screen visit is still
active. This protects a new draft even when the user revisits the same hash.

### Leaving an editor

The active item or repair form registers a comparison with
[DraftGuard](../src/DraftGuard.tsx). It reads the actual form controls on
departure so applied document fields and removed component terms count.
The opening values stay in the form's memory. The comparison ignores
empty warranty pairs and treats incomplete date input as a change.
It pauses during submission, when fields are inert and Cancel can still
abort a queued write. A failed save resumes the original comparison.

Links, repair cancellation, archive and demo exit check before acting.
For Back and Forward, the browser has already changed the hash. App keeps
the form mounted and uses a numeric history position to return to the
original entry on **Keep editing**. No form values enter history state.
The [dialog](../src/DiscardDialog.tsx) focuses **Keep editing** first.
Leaving the document uses the browser's optional `beforeunload` warning.
An archive that finishes after a new repair draft starts or changes
refreshes the item in place so the editor stays open.

### Preparing a repair request

[RepairRequest](../src/RepairRequest.tsx) opens a native dialog with a
snapshot of the item and its [event list](../src/repairs.ts). This prevents
another tab from silently replacing a reviewed value. Only the name appears
in the initial message. The issue selector uses event dates for context.
Changing the issue resets selections for affected part, ticket and actual
cost. The remaining choices belong to the item.

Manual edits temporarily disable the choices so a change cannot overwrite
the text. Only **Copy message** calls the clipboard API, with the exact
nonblank preview. A failed write selects the text for manual copying.
Closing the dialog discards its state and returns focus to the trigger.
There is no application storage, backup field, provider request or outbound
message for a draft. The device manages the clipboard independently.

### Canceling a queued write

An editor can reopen without a hash change. A visit check alone cannot
protect a second repair draft on the same item. The Add/Edit item form,
repair editor and backup page each create an `AbortController` per submission. Their explicit
Cancel actions abort a pending request. The repository passes the signal
to Web Locks and checks it again before the synchronous read, validation
and write. A canceled completion cannot close a new editor or redirect it.

Canceling a preview requires no write. Once a write commits, cancellation
cannot roll it back. Following another link does not cancel a submitted
form or full replacement. Closing or leaving a recovery dialog
aborts its pending request.
The item form announces a pending save and keeps Cancel available while
disabling repeat saves and document selection. Item saves and archive
actions retain the existing visit checks. Archive has no cancellation step.
Demo writes run synchronously against their separate in-memory map.

## Record model and rules

The [collection schema](../src/collection.ts) is also the backup format. The
following is a valid empty collection. **Confirming this replacement clears
the household.**

```json
{"format":"MendMap","version":6,"items":[],"repairs":[]}
```

| Record | Stored fields and constraints |
| --- | --- |
| [Item](../src/items.ts) | `id`, boolean `archived`, `warranties` and string fields `name`, `brand`, `model`, `serial`, `part`, `purchaseDate`, `channel`, `seller`, `warrantyEnd`, `coverage`, `phone`, `email`, `website`, `serviceUrl`, `note`. Only the name needs content. The channel can be blank, Online, In store or Other. Links require HTTP(S) with a host. Email has a single-address check. |
| Warranty row | Ordered `scope` and `term` strings. Either may be empty. The form omits wholly blank rows and the schema rejects them. Component terms never set the whole-item date. |
| [Repair](../src/repairs.ts) | `id`, existing parent `itemId`, nonblank `issue`, required `eventDate` defaulting to today, plus `part`, `contact`, `ticket`, `serviceDate`, `outcome`, `cost` and `currency`. A cost can be blank. Currency defaults to INR. Editing preserves the repair ID. |

Version 5 adds an optional nonempty `maintenance` array to each item.
Each task has an ID unique within its parent item, nonblank single-line `task`,
calendar date `due`, positive integer `months`, string `notes` and boolean
`paused`. Versions 2 through 4 reject the new key. Removing the last task
omits the key so an older household can migrate without extra task data.
The repository compares the original item under the household lock,
preserves tasks on item edits and archive changes, and saves the whole
item with its tasks. Recovery of a missing item includes its schedules.

[MaintenancePanel](../src/MaintenancePanel.tsx) reuses the draft guard,
validation feedback and cancellable saves. The dashboard sorts active
tasks by due date. The item view retains paused schedules. Mark done
previews a date computed from the local completion day. Calendar arithmetic
uses the target month's last day to clamp the day of month. Only the next
date and completion history change. Repairs and spending stay separate.

Version 6 adds an optional nonempty `maintenanceHistory` array per item.
Versions 2 through 5 reject that key and migrate without inferred work.
Each row stores a unique completion ID within the item, task ID, task name
at entry, calendar date and notes. The task ID can outlive the schedule.
New entries reject future dates against the local clock. Restore checks
calendar validity independently of the device's current day.
The repository checks the original item and task under the household lock
and appends the completion in the same write as the due date. Recording
older work preserves the current reminder, including manual rescheduling.
The dashboard and item compute the latest date per task ID. Backup comparison
matches tasks and completions by their respective IDs within the item and
warns about removals before replacement.

[MaintenanceHistory](../src/MaintenanceHistory.tsx) opens corrections
against the item and completion as reviewed. The repository verifies both
under the household lock and commits the corrected history and any selected
reminder change together. Removing the last row omits the history key.
Format 6 stays unchanged. Task names recorded at completion stay intact.

The preview and write share `reminderAfterCorrection`. It compares the
maximum completion dates before and after the change for the same task ID.
A tie leaves the date unchanged. When the maximum changes, the current
interval supplies an optional alternative. The saved due date remains the
default because format 6 does not distinguish manual dates. Removing the
only completion allows an explicit date instead. A missing schedule stays
absent, even if a new task has the same name.

Version 4 adds the optional repair key `status`. Its only values are Open,
Scheduled, Completed and Cancelled. Scheduled requires a valid service date.
Clearing status omits the key, so migration adds no bytes to existing repairs.
Versions 2 and 3 reject the key. No outcome or date implies a status.
Backup comparisons check both key counts and values to detect clearing or
adding a status. The preview labels the change **Repair status**.

Optional text fields use empty strings in memory. Model, serial and part
numbers preserve leading zeroes. The serial is single-line manual text
and stays outside the document reader's suggested fields. Calendar dates use valid local
`YYYY-MM-DD` values. The dashboard refreshes its day at local midnight and on
window focus. A missing `warrantyEnd` yields “Unknown.” Earlier dates yield
“Recorded period elapsed.” Today and later dates yield “Within recorded
period.” The provider decides actual coverage.

[Money rules](../src/money.ts) convert nonnegative decimal strings to integer
minor units. JPY uses zero decimal places, INR, USD, EUR and GBP use two,
and KWD uses three. Inputs are capped at 24 characters and 999,999,999,999
minor units. Actual repair costs use the same parser. Comparison requires two
valid amounts in one currency. **Replacement price − repair quote** is positive
when repair costs less, negative when replacement costs less and zero for a
tie. It estimates only the upfront amounts entered, without exchange rates,
lifespan or future costs.

The simple comparison is the default. Detailed mode sums parts, labour
and the technician visit on one side and product price, delivery and
installation on the other. Each side has at most three bounded inputs,
so even their maximum sum fits in a safe integer. A blank optional charge
contributes nothing. At least one repair amount and the product price
must be explicit, including zero. An invalid entry suppresses its subtotal
and the comparison. Both modes use the same signed subtraction and only
the active mode supplies amounts. Neither draft goes to the repository.

Adding Quote B keeps the original repair inputs as Quote A. Both quotes
share the same replacement inputs and currency. Each repair subtotal uses
the same charge validation. The calculator evaluates A − B, replacement − A
and replacement − B independently in integer minor units. A missing product
price prevents comparison with replacement but leaves A − B available.
Removing B clears its simple and detailed inputs together. Adding it again
focuses the first new field in the active mode.

The [repair spending summary](../src/Timeline.tsx) receives the timeline's
item-specific entries. [repairSpending](../src/repairs.ts) counts recorded
and missing actual costs across all statuses. Zero counts as recorded.
Each currency has a separate integer total. With 10,000 entries the sum
can exceed JavaScript's safe integer range, so totals use `bigint` and
pass a scaled decimal string to the currency formatter. The summary is
derived on render. It adds no stored fields or backup keys and never
reads calculator inputs.

[householdSpending](../src/repairs.ts) groups matching entries by item ID
and filters on the year of the saved event date. Each included item with
entries contributes its own repair summary once. Totals remain separate
by currency. Sorting compares only the selected currency, puts missing
amounts after zero and retains the household's name order for ties.
The dashboard uses active items across all years independently of search.
App keeps report filters in memory across item visits, resets them on
household switches and never stores them in backups, URLs or titles.
The edit and comparison routes carry the optional `/spending` suffix
back to item details. A selected year or sort currency stays available
when another tab edits away its last matching repair.

## Storage and compatibility

[repository.ts](../src/repository.ts) reads and writes `mendmap.collection`
in `localStorage`. The small, text-only collection fits one synchronous
read and replacement. Every save serializes the entire household, so size
and available browser storage matter.

1. Acquire the same-origin Web Lock named `mendmap.collection` and read the
   latest validated snapshot under the lock. New items and repairs use
   `crypto.randomUUID()`.
2. Compare an edited record with its original snapshot, or the entire
   household with a restore preview. The comparison uses serialized JSON.
   A mismatch rejects the change. Updates to other records survive.
3. Validate the resulting collection and call `setItem` once. Refresh the
   originating view only after success. Other tabs receive storage events.

When the collection key is absent, the repository reads version 1
`mendmap.item.*` entries. Each key suffix becomes the item ID. A nonblank
legacy `terms` string becomes one verbatim term with an empty scope. A
present collection takes precedence even when empty. An invalid collection
triggers the storage error screen, preventing a silent reset.

The repository separates access to the storage object, keys and values
from decoding the resulting snapshot. A `HouseholdReadError` identifies
an access failure or unreadable records without exposing browser or parser
messages. Locked writes use the same read and validation steps. Either
failure stops the write before any replacement or legacy cleanup.

[StorageRecovery](../src/StorageRecovery.tsx) takes the place of the
requested screen during a failed read. Retry repeats the read on the same
route. A successful read or a valid update in another tab restores the
requested screen. The guidance points to the normal confirmed restore
in an empty, separate profile. The affected household cannot supply a
validated comparison snapshot, so recovery offers no in-place replacement.

Version 3 adds the optional `serial` key. Storage and backup inspection use
the same decoder. Version 2 must omit this key. All versions supply an
empty string for an absent serial before validation. An explicit number,
null, line break or oversized value fails validation. The serializer omits
empty serials for storage, export, size checks and snapshot comparisons.
This keeps a full version 2 collection within the byte limit and avoids
false conflicts when another tab upgrades an unrelated item.

Reading or exporting an older household leaves storage unchanged. Reload
older tabs before the first successful write, which stores version 6.
The repository verifies the write before removing unchanged version 1
keys. Builds that only understand earlier versions cannot read upgraded households.

The validator requires the exact field sets, scalar types, valid dates and
contacts, supported currencies and existing repair parents. IDs must be
unique across both arrays and match `[a-zA-Z0-9_-]{1,128}` in full.
Each text field allows 8,192 UTF-16 code units. Limits are 100 rows per item,
2,000 items, 10,000 repairs and 2 MiB of serialized UTF-8 JSON.

The item and repair forms share [limits](../src/limits.ts) with the collection
validator. They compare the values that would be saved after normalizing
whitespace. Warranty checks retain the displayed row index while skipping
empty pairs. Import applies selected values without clipping review edits.
Adding, removing or importing rows triggers a fresh check.

[Form errors](../src/formError.tsx) associate the first problem with its
control using `aria-invalid` and `aria-describedby`. Editing shows a limit
warning without moving focus. Submit checks the draft before requesting
a Web Lock, opens any enclosing disclosure and focuses the affected
control. The locked write and backup validation still enforce all limits.

## Backup and restore

[backup.ts](../src/backup.ts) exports the validated collection through a
temporary blob URL. Version 6 JSON includes saved serial numbers, archived
items, schedules, completion history, repair IDs and recorded statuses.
Versions 2 through 6 can be restored.
Demo filenames start with `mendmap-demo-`. Keep exported files private.

Selection checks the 2 MiB file limit before reading UTF-8 JSON and applying
the collection validator. A new selection clears the previous preview and
invalidates outstanding reads. After validation, the restore preview
indexes each current array by ID and compares incoming records of the
same kind. It counts additions, changes, removals and unchanged records
separately for items and repairs. The comparison ignores JSON key order
and the order of records. It preserves warranty row order, compares
archive status and detects changes to a repair's parent ID. The preview
keeps the counts and paired records in memory and never writes either
snapshot.

Cancel returns home. Only explicit confirmation replaces both arrays
after the stricter locked snapshot check. A stale preview clears the
comparison and returns focus to the file chooser for a fresh review.
A failed storage write keeps the preview available for retry. There is
no conflict resolution or automatic undo.

### Read-only verification

[Verify backup](../src/VerifyBackup.tsx) opens a dialog with a separate
file input. It shares the restore file reader, decoder, ID comparison and
[comparison table](../src/BackupComparison.tsx). The reader retains the
original validated version number for display before comparing normalized
records. A match requires zero additions, removals and changes for both
record types. Only differing comparisons retain record pairs for review.
File access, validation and household read failures have distinct messages.

Verification reads the active household after decoding the file. A newer
selection supersedes any pending result. Household saves and relevant
storage events invalidate a displayed comparison outside the demo. The
dialog never sets the restore preview, writes storage, creates a snapshot
or connects a file. Closing it discards the result and returns focus to
the trigger.

### Detailed comparison

The same ID matching pass produces the counts and pairs for verification,
file restore and snapshot restore. Items and repairs are matched separately.
[BackupComparison](../src/BackupComparison.tsx) starts collapsed. Opening
the list builds [record descriptions](../src/backupDetails.ts) and indexes
repair parents on each side. It renders ten rows per page. Only the
expanded record produces a table of field values. Collapsing the list
discards the filter, page and expanded record.

The changed-field table compares stored strings, preserving leading
zeroes. It keeps each warranty scope with its term by row position because
warranty rows have no IDs. Repair costs retain their own currency, and
a moved repair shows both parent IDs even if the names are identical.
Values are rendered as plain text. The comparison itself has no persistent
state or telemetry.

### Recovering a missing item

Only file and snapshot restore previews supply a [recovery action](../src/RecoverRecord.tsx)
for an expanded added item. The preview builds a proposed household by
appending the item and every repair whose parent ID matches it. It checks
all selected IDs against both current arrays and validates the combined
collection before offering confirmation. Names never determine identity.

On confirmation, the [repository](../src/repository.ts) repeats the checks
under the household lock. It compares the entire household and, for history,
the entire source snapshot with the preview. The optional recovery snapshot
contains the household before any additions. The write rechecks the current
household and history setting after asynchronous work. It saves the combined
collection once, preserving IDs, archive flags, schedules, maintenance history and repair links in format 6.
The usual save event updates a connected file. Demo recovery uses only
the in-memory store. A successful recovery opens the item on the same visit.

### Recovering a missing repair

The same dialog handles an added repair. The recovery target carries the
record kind and ID. Both preview and submission use `prepareRecovery` to
find the repair in the validated backup, check the ID against both current
arrays and resolve its parent in the current items by `itemId`. A missing
parent blocks individual recovery. A renamed or archived parent keeps its
current details. The dialog shows that current parent and the incoming
repair, including distinct event and service dates.

The proposed household appends exactly one original repair. It passes
through the same combined validation, locked snapshot checks and write as
item recovery. The [timeline](../src/Timeline.tsx) uses the existing
descending event-date order. Verification has no recovery action.

### Backup history

The [history panel](../src/BackupHistoryPanel.tsx) is available outside
the demo. The `mendmap.history` preference in localStorage starts unset.
Only `on` authorizes creation. Turning it off leaves existing snapshots
available. A browser without IndexedDB can still restore a file with
history off. Ordinary edits do not access the snapshot store.

[Snapshot storage](../src/backupHistory.ts) keeps one newest-first list
in a separate IndexedDB database. Each entry contains a random ID, the
creation time and a serialized, validated household. Existing snapshots
use the same decoder as downloaded files.
The history itself is never exported. The browser can hold up to five
2 MiB payloads plus metadata, subject to quota. Matching the newest
payload avoids an extra copy. Inserting a new snapshot and dropping the
oldest share a transaction. Each read for preview or download runs the
collection decoder. An unreadable payload can be deleted independently.

The repository serializes history mutations with household writes using
the same Web Lock. A restore rechecks the household, history setting
and selected snapshot under that lock. With history on, a recovery copy
must commit before the restore writes the household. The repository checks the
household and cancellation again after the asynchronous work. IndexedDB
and localStorage cannot commit together. If the household write fails,
MendMap attempts to put the prior list back under the lock. A second
failure or a browser interruption can leave the new snapshot in history.
Only a successful household write triggers automatic file backup.

Sibling tabs refresh on a BroadcastChannel message with no record values,
on preference changes and on focus. See the
[recovery checks](evidence-pack/README.md#backup-history).

### Automatic file backup

The optional [file panel](../src/FileBackupPanel.tsx) connects one
user-selected JSON file outside the demo. The browser household stays
authoritative. The [file module](../src/fileBackup.ts) opens the file
before writing. A [Save As picker](https://wicg.github.io/file-system-access/#api-showsavefilepicker)
may clear a destination before inspection,
so the manual download supplies the initial copy. The picker accepts a
zero-byte file or a valid snapshot that serializes to the current household.
Differences require a separate, explicitly confirmed restore or a new file.

IndexedDB stores the file handle. A separate `mendmap.file` localStorage
entry holds a random connection ID, SHA-256 fingerprint of the last verified
bytes and an optional write time. None of this enters the collection or
export. Loss of the marker disables the connection. Disconnect removes
the marker and forgets the handle without deleting the user's file.

After a successful non-demo write the repository emits a local event
with no record data. The [backup hook](../src/useFileBackup.ts) takes a
separate Web Lock across tabs, reads the latest household and checks
permission without prompting. Only a user action requests permission.
Reload, window focus and sibling updates check the file without writing.
Browser saves remain independent of file failures.

The writer checks the fingerprint, stages the new JSON, then checks the
original bytes and household again before closing. A conflict aborts the
staged replacement. Readback must match before the fingerprint and last
write time advance. An external program can still race the final check and
close. Closing the tab can interrupt a write. This file has no version
history. Keep independent copies before replacing a household.

## Document import and privacy

1. [DocumentImport](../src/DocumentImport.tsx) uses the same local pipeline
   for receipt and warranty controls. Selecting a file opens a modal and
   starts a 45-second deadline before the dynamic reader import. Cancel,
   Escape or leaving the form aborts the request. Late results are ignored.
2. [readDocument](../src/readDocument.ts) checks the 8 MiB limit and file
   signature. PDF.js examines up to three pages. Each page uses embedded
   text if it yields suggestions or identifies ambiguous fields. This
   prevents a second OCR pass from turning a known conflict into a single
   suggestion. Other pages are rendered for OCR.
   The reader reports skipped pages and truncation. JPEG and PNG headers
   are checked for a maximum of 24 million pixels and 12,000 pixels per
   side before decoding. OCR images are scaled to a longest side of at
   most 2,000 pixels.
3. [documentOcr](../src/documentOcr.ts) runs Tesseract with English data and
   caching disabled for the recognition engine. One reader can reuse its
   worker across pages. Cleanup terminates it. [Vite](../vite.config.ts)
   copies PDF resources and OCR assets into `dist/document-assets/`.
   Hashed reader chunks and workers also ship under `dist/assets/`.
4. The [parser](../src/documentSuggestions.ts) excludes lines containing
   recognized billing, payment or card labels before splitting columns.
   A supported label followed by a colon starts a field at the beginning
   of a line or after whitespace. A URL can retain its scheme, port and
   path. Each suggestion shows only its own source segment. The reader
   skips competing scalar values, validates dates and requires an explicit
   whole-item label for an end date. It bounds the labels on one line to
   the number of supported scalar fields plus ten scope and term pairs.
   The focused review heading references notices alongside existing page notes.

   For purchase and whole-item end dates, [documentDay](../src/items.ts)
   converts year-first dates, English month names and year-last numeric
   dates to `YYYY-MM-DD` before comparing repeated fields. It checks both
   numeric orders against the shared calendar validator and accepts only
   one distinct valid day. The browser locale never selects an order.
   Equivalent dates share the first source excerpt in review. An unreadable,
   invalid or conflicting date suppresses suggestions for that field and
   the notice names the field for manual entry. Stored dates and backup
   validation still use the strict format.

   Multiple components on one line must form adjacent pairs in a
   consistent order. A scope and term on consecutive lines can pair only
   when each is the sole field on its line. A skipped, blank or unrelated
   line breaks adjacency. A single term can have a blank scope. The
   review offers up to ten distinct warranty suggestions per document.
5. Review shows source excerpts and existing scalar values. All choices
   start unchecked. Each component fieldset, scope, term and checkbox
   shares a visible number counted only among warranty suggestions.
   The original suggestion index still links the inputs for each pair.
6. The review form uses the shared [form error handling](../src/formError.tsx).
   Before applying any selection it checks for a selected term that is
   empty after trimming. Focus moves to the first invalid term. Editing
   or deselecting it rechecks the form without moving focus. A blank
   scope remains valid. Closing the dialog discards validation state
   and returns focus to the file control.
7. Applying a valid selection fills editable fields and appends the
   selected warranty pairs. Only saving the item writes the approved
   draft. No source file, image, raw text or excerpt belongs to the schema.

Label filtering cannot detect every private value, layout or OCR error.
Review remains necessary. The change does not scan or edit saved records.
Assets may load over the network. The app has no remote extraction,
analytics or record sync. Contact links use saved destinations on user
action. Storage and JSON exports have no app-level encryption.

## Failure and verification

The [root TypeScript project](../tsconfig.json) includes a separate
[browser project](../tsconfig.browser.json) for the Playwright configuration
and all TypeScript files under `tests/browser/`. It inherits DOM types and
no-emit settings from the app, adds Node types for the test runner and
keeps its own build cache. This lets `npm run typecheck:browser` and
`npm run build` check the same files without adding Node globals to the app
or running a browser.

The [Chromium job](../.github/workflows/ci.yml) depends on the existing
checks. Pull requests and pushes to `main` get an isolated Ubuntu runner
with a 15-minute job limit. It rebuilds from the checked-out revision so
Playwright previews a fresh bundle without sharing artifacts between jobs.
The explicit `MENDMAP_BROWSER=chromium` setting selects Playwright's headless
shell, including on Windows where the default is Edge. The suite uses one
worker and no retries. CI rejects focused tests. Only a successful main
run can produce the manual release instructions.

| Failure | Recovery and evidence |
| --- | --- |
| Missing record or invalid item or repair | Unavailable routes link home. Field errors focus the invalid control and describe the problem. [Browser checks](../tests/browser/acceptance.e2e.ts) |
| Blocked storage or unreadable records | Check site permissions or version compatibility, then retry. Keep the original intact when restoring elsewhere. [Recovery guidance](../README.md#if-mendmap-cannot-open-your-household) |
| Quota, missing locks or concurrent edits | Failed writes leave the previous collection intact. Export remains possible if records are readable. Reopen stale records. [Storage tests](../src/backup.test.tsx) |
| Unsupported backup or changed preview | Reject before replacement and allow a new selection. [Backup tests](../src/backup.test.tsx) |
| Missing reader asset, timeout, unreadable file or cancellation | Preserve the editable draft and allow manual entry. [Import tests](../tests/browser/document-import.e2e.ts) |

See [how to run checks](../README.md#tests-and-checks) and the
[dated verification record](evidence-pack/test-matrix.md#december-13-recheck) for tested
environments, known gaps and the distinction between emulation and handset use.
