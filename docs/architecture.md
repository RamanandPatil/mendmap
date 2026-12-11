# MendMap architecture

**Recommendation.** Keep the existing static React, TypeScript, and Vite app.
Use component state for drafts, plain CSS for layout, pure functions for
warranty and cost rules, and one browser storage module. A household should
be able to open an item and prepare a call without a network request for its
data. [MVP plan and acceptance criteria](plan.md)

## Implementation choices

| Decision | Recommendation and trade-off |
| --- | --- |
| UI and navigation | Extend the existing React screens, hash routes, and CSS. A router, global state library, or server-rendered framework would add dependencies for a handful of local screens. A vanilla-JS rewrite would discard working forms and navigation tests. |
| Persistence | Keep versioned JSON in localStorage for a small text-only collection. Synchronous reads and writes make collection size a practical limit. IndexedDB offers asynchronous transactions and would be worth revisiting if volumes or storage requirements grow. [MDN on Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API) |
| Document assistance | Load a bundled PDF text reader on selection. Use a local OCR worker for images or scanned pages, with its assets served by the app. Manual entry has the lowest cost and stays available throughout. Cloud OCR would require sharing the file. |
| Checks | Reuse Vitest for rules and storage, React Testing Library for flows, Oxlint, and the TypeScript/Vite build. Use a browser and a physical phone for layout, file selection, cancellation, and mobile runtime. |

## Boundaries and data flow

- **Views.** Extend the dashboard, item detail and shared Add/Edit form. Keep
  loaded records in React state and keep unsaved form edits separate. A
  repair editor belongs to its item. The calculator needs only transient state.
  Continue using the project's existing route and focus handling. [App](../src/App.tsx) · [Item form](../src/ItemForm.tsx)
- **Rules.** Reuse the item validators and local-calendar date helpers.
  Apply the same date, contact and field rules to typed values, accepted
  suggestions, and restored data. Derive warranty status at display time,
  including after a day change. [Current item rules](../src/items.ts)
- **Storage.** Route all persistence through one module. A form submits a
  validated change, the module commits it, then the UI reports success.
  A failed write leaves the draft available for correction or retry.
- **File boundaries.** A document reader returns candidate fields and source
  excerpts to the open form. A backup reader returns a validated collection
  to the restore preview. Only explicit save or confirmed restore commits data.

## Proposed data model

| Record | Fields and rules |
| --- | --- |
| Item | Stable generated text ID and nonblank display name. Optional brand, model, standing part number, purchase date, channel, seller, whole-item warranty end date, coverage notes, support phone, email, website, direct service URL, and short note. Identifiers remain text, including leading zeroes. |
| Warranty term | An ordered list owned by an item. Each entry holds two editable strings, **Applies to** and **Warranty term**. Examples are “motor only” paired with “10 years” and “all other parts” paired with “1 year.” Allow either half to be missing and omit wholly blank rows. Keep the whole-item end date independent of these rows. |
| Repair entry | Stable generated ID, parent item ID, required issue or event description, and required local event date defaulting to today. Optional affected part number, contact route used, ticket reference, service date, outcome, and actual cost with currency. Keep updates on the same ID. Show entries by event date, newest first. |
| Cost comparison | Two user-entered, nonnegative amounts and a shared currency. Calculate in integer minor units at that currency's precision. Difference = replacement price − repair quote. A positive result means repair has the lower estimated upfront cost, a negative result favors replacement, and zero means equal. Exclude lifespan, future faults, and unentered costs. |

Store calendar dates as valid YYYY-MM-DD strings and interpret them locally.
A blank whole-item date gives “Unknown.” The period includes its recorded
end date. A provider determines whether a particular repair is covered.
Display missing facts as “Not recorded” and create contact actions only
for saved values. Validate email and restrict web links to HTTP(S).

## Storage and compatibility

Week 1 used per-item keys prefixed with `mendmap.item.` and version 1 field records.
The current `mendmap.collection` key holds a version 2 collection tagged `MendMap`,
with separate arrays for items and their repair entries. A validated restore replaces
that key in one write. The schema admits only structured item and repair fields.

On first upgrade, ask users with another old app tab open to reload it.
Read and validate all legacy records before committing the new collection.
Keep original IDs, empty values, purchase and contact details, and coverage
notes. Carry the old free-text warranty term verbatim into a row with an
empty scope so the owner can clarify it later. On failure keep legacy data
available for recovery. After a successful upgrade, the new collection is
authoritative, including when a confirmed restore contains zero items.
Verify the new collection before cleaning up migrated keys.

For a collection write, acquire one same-origin Web Lock shared by all new
writers, re-read current storage, and apply the change to that snapshot.
Check the original record on edit and the previewed collection on restore.
If either has changed, preserve the draft or backup and ask the person to
review the latest version. Refresh lists on storage events. Use HTTPS or
localhost for this path. If a lock is unavailable, show a storage message
and keep readable data available for export. [MDN on Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)

## Backup and restore

1. **Export.** Validate the current collection, then serialize an allowlist
   of saved fields into UTF-8 JSON with a MendMap format tag, schema version,
   items (including warranty rows), and repairs. Use generated IDs to preserve
   relationships. Download on user action. Explain that the file contains
   readable household records. Report a download error with a retry action.
2. **Inspect.** Check file size before reading, parse JSON in memory, and check
   the format tag, supported version, object/array shapes, allowed fields and
   scalar types. Validate unique nonempty IDs, existing parent references,
   real calendar dates, enumerated channels, safe contacts, and finite,
   nonnegative monetary amounts at the declared precision. Production limits
   for file size, strings and counts must also apply at save/export so every
   supported collection can round-trip. Reject unsupported versions intact.
3. **Preview.** Show incoming and current item/repair counts. State that
   confirmation replaces the current collection, including for an empty backup.
   Offer export of the current collection before replacement. Cancel returns
   to the dashboard with the existing data.
4. **Commit.** Recheck the preview under the write lock and commit the entire
   validated replacement with one storage write. Show the failing field or
   record category for invalid input, without echoing private content.
   A parse, validation, conflict, or quota failure leaves existing data intact.

## Document import and privacy

On Add and Edit, accept a user-selected PDF, JPEG, or PNG. Check size and
recognizable content before processing. Bound rendered pages and decoded
image size on the phone trial. If a limit is reached, identify which pages
were processed so partial results stay clear. Support cancel and terminate
the worker on cancel or close. For encrypted, unreadable or unsupported
files, explain the issue and return to the editable draft.

Show recognizable suggestions beside short source excerpts. Allow accept,
correct, or skip per field. Ask before replacing an existing value. Preserve
both a term and its scope together. An ambiguous scope stays unresolved.
Discard the selected bytes, images, excerpts, and extracted text after review.
Only fields the user approves can enter a saved record or backup.

The reader uses PDF.js for embedded text and Tesseract.js with bundled English
data for photos and PDF pages without usable labeled text. It loads the relevant
worker after file selection. The reader inspects file signatures and limits
each file to 8 MiB, reads the first three PDF pages, and checks photo dimensions
before decoding. The OCR input is scaled to at most 2,000 pixels on its longest
side. A 45-second timeout cancels processing. Extraction recognizes labeled
values and unambiguous dates in YYYY-MM-DD, leaves competing values for manual
entry, and requires a whole-item label before proposing an end date.

Keep app records within this browser profile and origin. Explain that losing
the profile or clearing site data removes access to the records. Bundle
processing assets locally and omit analytics, external fonts, and request
payloads containing item or document data. Provider links open on user
action. Use fictional fixtures and keep document contents out of logs.

## Failure and verification

| Exercise | Expected recovery |
| --- | --- |
| Empty dashboard, missing contact, or unknown item route | Offer Add item, Edit item, or Return to dashboard respectively. A name alone is enough to save. |
| Invalid date, URL, or amount | Identify the field and its correction in text. Preserve all other input. An incomplete cost comparison has no result. |
| Storage unavailable, corrupt, or full | Distinguish failure from an empty household. Keep the saved collection intact, retain unsaved edits in the open form, and provide retry. |
| Bad backup, stale restore preview, or failed replacement | Return a specific reason, keep current data, and allow another selection or preview. Exercise a failed write after successful validation. |
| Unreadable scan, conflicting suggestion, or canceled import | Retain manual edits. Offer review of usable fields and a path back to manual entry. Test cancellation during processing and during review. |

During implementation, test the rules and failure paths with fictional
fixtures. Include migration, two-tab edits, export/restore equivalence,
and no document contents in storage, backup or network traffic. Run
`npm test`, `npm run lint`, and `npm run build`. Record actual results
and accessibility observations in the evidence pack. [Release checks](plan.md#success-criteria)
