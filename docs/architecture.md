# MendMap architecture

MendMap is a static React and TypeScript app built with Vite. A household
belongs to one browser profile and origin. Loading the page and document
reader requires static assets. Reading and writing household records requires
no application server. [Product decisions](plan.md) · [Deployment](../README.md#deployment)

This describes the working tree. The December 13 cancellation and import
changes are local. See the [project review](project-review.md#findings-and-fixes)
for how the public build differs.

## Screens and state

[App.tsx](../src/App.tsx) owns the active household, current hash, loaded
collection, local day and navigation notices. [Shell](../src/Shell.tsx) and
[Link](../src/Link.tsx) supply the page frame, skip link and keyboard-reachable
links. Plain CSS controls reflow. Hash changes focus the new page heading.
Item detail uses a generic tab title while the heading identifies the item.

| Route | Responsibility |
| --- | --- |
| Empty hash or `#home` | Sort items by name. Separate archived items and order active whole-item end dates from today forward. |
| `#add`, `#edit/<id>` | [ItemForm](../src/ItemForm.tsx) holds a manual draft and the original edit snapshot. [WarrantyFields](../src/WarrantyFields.tsx) manages repeatable rows. Document review can fill this same form. |
| `#item/<id>` | Show saved contacts, identifiers, purchase facts and warranty details. [Timeline](../src/Timeline.tsx) filters repairs by parent and orders them by descending event date. Archive changes the item's flag. |
| `#compare/<id>` | [Calculator](../src/Calculator.tsx) owns the two temporary amounts and currency. Closing the view discards them. |
| `#backup` | [BackupPage](../src/BackupPage.tsx) owns the selected collection, preview snapshot and confirmation state. |

[DemoStorage](../src/demo.ts) implements the Storage interface using an
in-memory map. Entering the demo seeds nine active items, one archived item
and six repairs relative to the local day. Only demo mode passes repairs to
the dashboard's upcoming visits panel. Demo writes bypass browser locks and
affect only this map. Reload drops it. Exit reads the saved household again.

The app listens for hash and storage changes. It reads again immediately
after subscribing so a change between initial load and subscription is visible.
A queued write can finish after navigation. Its completion refreshes only the
originating household, and redirects only if the same screen visit is still
active. This protects a new draft even when the user revisits the same hash.

### Canceling a queued write

An editor can reopen without a hash change. A visit check alone cannot
protect a second repair draft on the same item. The repair editor and
backup page each create an `AbortController` per submission. Their explicit
Cancel actions abort a pending request. The repository passes the signal
to Web Locks and checks it again before the synchronous read, validation
and write. A canceled completion cannot close a new editor or redirect it.

Canceling a preview requires no write. Once a write commits, cancellation
cannot roll it back. Following another link does not cancel the operation.
Item saves and archive actions still use the existing visit checks.
Demo writes run synchronously against their separate in-memory map.

## Record model and rules

The [collection schema](../src/collection.ts) is also the backup format. The
following is a valid empty collection. **Confirming this replacement clears
the household.**

```json
{"format":"MendMap","version":2,"items":[],"repairs":[]}
```

| Record | Stored fields and constraints |
| --- | --- |
| [Item](../src/items.ts) | `id`, boolean `archived`, `warranties` and string fields `name`, `brand`, `model`, `part`, `purchaseDate`, `channel`, `seller`, `warrantyEnd`, `coverage`, `phone`, `email`, `website`, `serviceUrl`, `note`. Only the name needs content. The channel can be blank, Online, In store or Other. Links require HTTP(S) with a host. Email has a single-address check. |
| Warranty row | Ordered `scope` and `term` strings. Either may be empty. The form omits wholly blank rows and the schema rejects them. Component terms never set the whole-item date. |
| [Repair](../src/repairs.ts) | `id`, existing parent `itemId`, nonblank `issue`, required `eventDate` defaulting to today, plus `part`, `contact`, `ticket`, `serviceDate`, `outcome`, `cost` and `currency`. A cost can be blank. Currency defaults to INR. Editing preserves the repair ID. |

Optional text fields use empty strings. Model and part identifiers remain
strings, including leading zeroes. Calendar dates use valid local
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
legacy `terms` string becomes one verbatim term with an empty scope. Reload
older tabs before the next write. After writing version 2, the repository
reads it back and removes only unchanged legacy keys if verification matches.
A present version 2 collection takes precedence even when empty. A corrupt
collection triggers the storage error screen, preventing a silent reset.

The validator requires the exact field sets, scalar types, valid dates and
contacts, supported currencies and existing repair parents. IDs must be
unique across both arrays and match `[a-zA-Z0-9_-]{1,128}` in full.
Each text field allows 8,192 UTF-16 code units. Limits are 100 rows per item,
2,000 items, 10,000 repairs and 2 MiB of serialized UTF-8 JSON.

## Backup and restore

[backup.ts](../src/backup.ts) exports the validated collection through a
temporary blob URL. The readable JSON includes archived items and repair IDs.
Demo filenames start with `mendmap-demo-`. Keep exported files private.

Selection checks the 2 MiB file limit before reading UTF-8 JSON and applying
the collection validator. A new selection clears the previous preview and
invalidates outstanding reads. Review shows current and incoming counts,
including a warning for an empty household. Cancel returns home. Confirming
replaces both arrays after the locked snapshot check. A stale preview
requires choosing the file again. There is no merge or automatic undo.

## Document import and privacy

1. [DocumentImport](../src/DocumentImport.tsx) uses the same local pipeline
   for receipt and warranty controls. Selecting a file opens a modal and
   starts a 45-second deadline before the dynamic reader import. Cancel,
   Escape or leaving the form aborts the request. Late results are ignored.
2. [readDocument](../src/readDocument.ts) checks the 8 MiB limit and file
   signature. PDF.js examines up to three pages. Each page uses embedded
   text if it yields suggestions, otherwise the reader renders it for OCR.
   The reader reports skipped pages and truncation. JPEG and PNG headers
   are checked for a maximum of 24 million pixels and 12,000 pixels per
   side before decoding. OCR images are scaled to a longest side of at
   most 2,000 pixels.
3. [documentOcr](../src/documentOcr.ts) runs Tesseract with English data and
   caching disabled for the recognition engine. One reader can reuse its
   worker across pages. Cleanup terminates it. [Vite](../vite.config.ts)
   copies PDF resources and OCR assets into `dist/document-assets/`.
   Hashed reader chunks and workers also ship under `dist/assets/`.
4. [documentSuggestions](../src/documentSuggestions.ts) looks for recognized
   colon-separated labels. PDF and OCR output can put multiple columns on
   one line. If a proposed value contains a recognized billing, payment or
   card label, the parser skips that line before creating a field or review
   excerpt. It keeps the original line positions so a skipped line cannot
   join unrelated warranty rows. It skips competing scalar values, validates dates
   and requires an explicit whole-item label for an end date. Adjacent
   warranty scope and term lines can form a pair. A term can have a blank
   scope. At most ten distinct warranty suggestions are offered per read.
5. Review shows source excerpts and existing scalar values. All choices
   start unchecked. Applying selected details fills editable fields and
   appends selected warranty rows. Closing clears review state and returns
   focus to the file control. Only saving the item writes the approved
   draft. No source file, image, raw text or excerpt belongs to the schema.

Label filtering cannot detect every private value, layout or OCR error.
Review remains necessary. The change does not scan or edit saved records.
Assets may load over the network. The app has no remote extraction,
analytics or record sync. Contact links use saved destinations on user
action. Storage and JSON exports have no app-level encryption.

## Failure and verification

| Failure | Recovery and evidence |
| --- | --- |
| Missing record or invalid item or repair | Unavailable routes link home. Field errors focus the invalid control and describe the problem. [Browser checks](../tests/browser/acceptance.e2e.ts) |
| Blocked storage, quota, missing locks or concurrent edits | Retry a failed read. Failed writes leave the previous collection intact. Export remains possible if records are readable. Reopen stale records. [Storage tests](../src/backup.test.tsx) |
| Unsupported backup or changed preview | Reject before replacement and allow a new selection. [Backup tests](../src/backup.test.tsx) |
| Missing reader asset, timeout, unreadable file or cancellation | Preserve the editable draft and allow manual entry. [Import tests](../tests/browser/document-import.e2e.ts) |

See [how to run checks](../README.md#tests-and-checks) and the
[dated verification record](evidence-pack/test-matrix.md#december-13-recheck) for tested
environments, known gaps and the distinction between emulation and handset use.
