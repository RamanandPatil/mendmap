# MendMap plan

## Problem and working audience

In one reported washing-machine repair, gathering the details needed to
request service meant searching email, SMS, and bills. The person making
the request was also unsure whether the warranty period had elapsed.
The working audience is the household member arranging a repair.
The frequency of this problem and the details other providers request
remain open questions. [Recorded observation](evidence-pack/README.md#understand)

## First MVP workflow

1. Open Add item directly on “Enter details manually,” the first option.
   Every item field listed below is available for typing or selection,
   including fields under more details. Save with just a recognizable name
   or complete the entire record without a file. Offer “Upload documents”
   second, with receipt and warranty choices that assist the same form.
2. Open the item from the dashboard. Put a compact “Request a repair” summary
   at the top of its detail page, with contact options followed by the facts
   someone may need to read aloud or enter into a provider's form.
3. Let the person fill in missing details as they find them. Show “Not
   recorded” for missing facts and offer only the contact actions they saved.
4. When the machine breaks, start a dated repair entry. Return to that same
   entry after contacting support or after service to add the outcome.

### What to capture, and when

| Form | Required to save | Optional capture |
| --- | --- | --- |
| Add item, at purchase or whenever the item is first recorded | Item name, such as “Washing machine” | Offer model number, purchase date, purchase channel, seller, warranty end date, and support phone up front. Offer “Upload receipt” and “Upload warranty” here. Group brand, warranty terms, support email, website, and direct service link under more details. |
| Edit item, whenever more details turn up | Keep the item name | All initial fields stay editable. Add a part number if it is a useful standing reference, a support note, or details from another receipt or warranty. |
| Log repair, when a fault occurs | Parent item (selected by opening its page), issue or event description, and event date (defaults to today, editable) | Show the item's saved model, purchase, warranty, and contact details for the support call. Record the affected part number, contact route used, and ticket reference when known. After service, add service date, outcome, and actual cost if known. |

In the washing-machine account the model and purchase facts had to be
retrieved during the breakdown. Asking for them while the bill is handy
could save that search. A part may only be identified during diagnosis,
and a ticket reference or repair outcome can arrive later. Keep these on
the relevant repair entry without overwriting a prior repair. A missing
model, document, or support number must never block starting a record.

### Information to keep with an item

| Group | Fields | Design decision |
| --- | --- | --- |
| Item identification | Item name, brand, model number, part number if relevant | Keep model and part separate. Store identifiers as text to preserve letters, punctuation, and leading zeroes. |
| Purchase | Purchase date, purchase channel (online, in store, or other), optional seller | Support may ask how the item was bought. A blank channel means the person has not recorded it. |
| Warranty | Recorded end date, optional stated term and coverage notes | Show the date beside its status. Use “Within recorded period” through the end date, “Recorded period elapsed” after it, and “Unknown” when absent. Compare local calendar dates. A term such as “10 years on motor” belongs in the terms with its scope intact. The provider confirms whether the repair qualifies. |
| Contact | Support phone, support email, support website, direct chat or ticket URL | Keep the general site and direct service link separate. Display the saved number or address for reading or copying. Open a saved web link only on user action and accept only HTTP(S) web URLs. |
| Other request details | Optional short support note | Allow an item-specific instruction, such as where to find the part label. Keep personal details and credentials out of notes. |

The summary is local. Opening a link takes the person to the provider, where
they choose what to share and submit. MendMap sends no item details itself.

### Receipt and warranty import requirements

1. Both upload actions must work on Add item and Edit item. Accept a PDF,
   JPEG, or PNG selected from the device. A person can import a receipt and
   then a separate warranty for the same item.
2. Read embedded PDF text locally. Use on-device optical character
   recognition (OCR) for image files and scanned pages without usable text.
   Bundle the processing assets with the app. File contents and extracted
   text stay in the browser.
3. Suggest only recognizable fields from the document: product name, brand,
   model number, purchase date, seller, stated warranty term and scope,
   explicit warranty end date, and printed support contacts. Preserve
   identifier formatting. If a detail is missing, unreadable, ambiguous, or
   fails extraction, leave its field blank for manual entry or preserve its
   current value if already filled. Other readable fields can still be reviewed.
   A statement about one component must not set the whole item's warranty
   end date.
4. Present suggestions beside their source text for review. Let the person
   accept, correct, or skip each field. Show an existing value alongside a
   conflicting suggestion and require an explicit choice to replace it.
   Accepted suggestions fill ordinary editable fields. A person can change
   them before saving and later through Edit item. Canceling preserves the
   current form, including unsaved manual edits.
5. For this first version, use the file only to fill the form. Discard the
   document and raw extracted text after review. Persist and export only
   approved item fields. Exclude billing addresses and payment details.
   If a file is unsupported, encrypted, or unreadable, explain the issue and
   keep manual entry available.

## Remaining MVP scope

- Show household items and upcoming recorded warranty end dates on the dashboard.
- Keep repair history and the repair-versus-replace calculator in scope.
  Prioritize the support summary first. The reported repair provides no
  evidence about how someone weighs a repair quote against a replacement.
  Use user-entered costs and explain the comparison formula and its limits.
- Persist data in the browser, validate backup and restore, and use fictional
  items for demos.

## Out of scope for the first release
Accounts, cloud sync, document archiving, server-side uploads or OCR, serial
numbers, analytics, and external service integrations.

## Approved implementation plan

The collaborator approved this four-week plan on December 9, 2026. Each
week has a target the collaborator can check with fictional records.

Keep React, TypeScript, Vite, and Oxlint. Store structured records in a
versioned format in browser `localStorage`. Use JSON for backup and
validate a restore before replacing saved records. Use Vitest for rules
and React Testing Library for form and navigation tests. Load the bundled
PDF reader and OCR assets only when someone selects a file.

| Target | Deliverable | Acceptance check |
| --- | --- | --- |
| Week 1 | Manual item entry, dashboard with upcoming warranty dates, and repair-request summary | Save a fictional washing machine by name alone. After reload, open it from the dashboard, add a support phone and a model with a leading zero, and read both in the summary. Verify the warranty status with no date, on the local end date, and the following day. |
| Week 2 | Repair timeline, cost comparison, validated backup and restore | Add an outcome to an existing repair entry. Enter a replacement price and repair quote in the same currency. Show `replacement price − repair quote` and explain which option has the lower estimated upfront cost or whether the two are equal. Restore a valid backup and verify an invalid backup leaves the records intact. Try a fictional text PDF and a scan on a mobile device to assess extraction accuracy and runtime early. |
| Week 3 | Optional receipt and warranty import on Add and Edit | Exercise the import criteria below with a text PDF, a scanned PDF, a JPEG, and a PNG. Include conflicting and partially legible fields, a component-only warranty, and cancellation after manual edits. Record mobile runtime and verify document data stays on-device. |
| Week 4 | Accessibility review and release preparation | Complete the core flows by keyboard and at a narrow viewport. Check labels, focus, contrast, and validation. Record actual test, lint, and production build results. Update the README and evidence pack with verified behavior. |

Review the next implementation step with the collaborator before changing
application code. Pushing, publishing, and enabling remote automation each
require separate approval.

## Success criteria

- A person can save a name-only item, return to add details, and see “Unknown”
  until a warranty end date is recorded.
- Starting with the default manual form, a person can enter every item field,
  save, reopen, and edit it without selecting a file or running extraction.
- From the item page, a person can locate the saved contact route, read out
  model and part numbers, purchase date and channel, and check the recorded
  warranty period without opening a second record.
- A person can log a repair outcome and compare user-entered costs.
- With a fictional text PDF, scanned PDF, and receipt or warranty photo,
  verify that recognizable fields appear for review and that only confirmed
  values reach the item record. Include a conflicting model number and a
  component-only warranty in the fixtures.
- An unreadable file or canceled review leaves manually entered values
  intact. Import makes no outbound request containing document data.
- With a fictional receipt showing a readable seller and an illegible model,
  a person can accept the seller, type the missing model, save, and later
  correct either value on Edit item. If a model was entered before import,
  the illegible model leaves that value intact.
- Data remains available after reload and can be exported and restored.
- Core flows work on mobile and by keyboard.

## Next validation step

Walk through Add item and Log repair with a fictional washing machine,
receipt, and warranty. Check which suggested fields the person can verify
at purchase and which become known during the support call. Before relying
on extraction, check its accuracy and runtime with fictional text and scan
fixtures on a mobile device.
