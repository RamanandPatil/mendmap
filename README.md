# MendMap

A privacy-first household repair and warranty tracker.

## Hosted app

Anyone with the link can [open MendMap on ChatGPT Sites](https://mendmap.boxypaper32.chatgpt.site) and choose **Explore fictional demo** to try a sample household. Household records stay in the browser that saves them. To move an existing household from a local copy, download its JSON backup, open **Household backup** on the hosted site and review the records before choosing **Replace household**.

## Use a repair passport

1. Choose **Add item**, enter a recognizable name, and choose **Save item**.
   All other fields are optional. Open **More details** for fields such as
   a part number, warranty terms, or a direct service link.
2. Open the item from the dashboard. **Request a repair** shows saved support
   contacts first, followed by model and purchase details and the recorded
   warranty period. Choose **Edit item** whenever another detail turns up.
3. Check **Upcoming warranty dates** for items whose recorded end date is
   today or later, ordered by soonest date. The period includes its end date
   in local time. A missing date gives “Unknown.” The provider confirms coverage.

From item details, **Archive item** removes the passport from the active collection and upcoming dates. Open **Archived items** on the dashboard to read its details or choose **Return to collection**.

Choose **Explore fictional demo** beside **Add item** to open nine active household items and one archived fan. Start with the drawer dishwasher. Its service visit and recorded warranty end date are both today. Open its repair timeline, edit the service date, then return to the dashboard to see the reminder move. The refrigerator has an elapsed whole-item warranty and a separate compressor term. The reading lamp has missing details you can fill in. **Exit demo** or reload to return to your own records. Each new visit starts with fresh sample dates.

## Warranty terms and repair history

Under **More details**, pair each component or scope with its warranty term. Only a whole-item end date changes the dashboard status. Existing free-text terms open as editable rows with an empty scope.

On the item page, **Log repair** starts a dated entry. **Edit repair** adds a part, reference, outcome, service date or actual cost to the same event. The timeline shows the newest event date first.

## Compare upfront costs

Choose **Compare repair and replacement** from an item. Select one currency for both amounts. The calculator subtracts the repair quote from the replacement price in integer minor units and shows the signed difference. For example, USD 300 minus USD 80 gives USD 220 lower estimated upfront cost for repair. The inputs last only while the calculator is open.

## Back up or restore a household

Open **Household backup** on the dashboard. **Download JSON backup** exports a readable copy of all items and repairs, including archived items and component terms. To restore, choose a file, compare the incoming and current counts, then choose **Replace household** or **Cancel**. An empty backup can clear the household after confirmation. Demo backups use the temporary household.

MendMap validates the format, version, field types, IDs, relationships, dates, contact links and costs. The same limits apply on save and restore (2 MiB, 2,000 items, 10,000 repairs, 100 warranty rows per item, and 8,192 characters per text field). Writes use Web Locks on localhost or HTTPS. On the first save after upgrading, existing per-item records are migrated together and verified before their old keys are removed. Reload older tabs first.

## Fill in details from a receipt or warranty

On **Add item** or **Edit item**, choose **Upload receipt** or **Upload warranty**
under the manual form. MendMap reads a PDF or runs English OCR on a scanned
page, JPEG, or PNG in the browser. Review the excerpts, select the details
you want to apply, and correct them before saving. An existing value changes
only when you explicitly select its replacement. Canceling keeps your draft.
If the reader fails to load or times out, focus returns to the upload control
and you can continue entering details in the same draft.
Use manual entry when the document lacks a recognizable label or clearly printed
value. Dates are suggested in YYYY-MM-DD format. A component term cannot set
the whole-item end date.

Each file can be up to 8 MiB. MendMap reads up to the first three PDF pages,
limits photos to 24 megapixels and 12,000 pixels on either side, and stops a
read after 45 seconds. The app bundles the reader, workers and OCR model.
Saved records and backups contain approved item fields. Document bytes and
source excerpts are discarded after review.

## Privacy
The app keeps item records in this browser's local storage. Return using
the same browser profile and site address to reopen them. Clearing site
data removes the records. A saved provider link opens when you select it.
Use fictional details for demonstrations.

## Run locally
Install dependencies with `npm install`, then start the Vite development
server with `npm run dev`.

Run `npm test` for the rules, app workflows, storage and backup tests, `npm run lint` for lint checks,
and `npm run build` for TypeScript checks and a production build.

After building, run `npm run test:browser` for keyboard workflows, accessibility,
320-pixel layouts, persistence and deletion against the production preview.
The suite starts its own loopback server and uses isolated fictional households.
It uses installed Microsoft Edge on Windows. On other platforms install the
Playwright Chromium browser with `npx playwright install chromium` first.
For the touch-enabled WebKit run, install WebKit with
`npx playwright install webkit` and set `MENDMAP_BROWSER=webkit` before running
the same browser test command.
The test matrix records the original failures, the fixes, and the latest
production browser and unit test runs. [Test results](docs/evidence-pack/test-matrix.md#webkit-regression-verification)

## Project evidence
The Review stage records confirmed defects, fixes, regression checks and the
owner's public-site mobile test. [Review report](docs/review.md)

The [problem brief](docs/problem-brief.md) defines the working audience,
interview questions, anonymous feedback template, and proposed usefulness checks.

The [first walkthrough interview](docs/evidence-pack/README.md#interview-01--washing-machine-repair)
records how the collaborator found the model and purchase date, which warranty
covered the control board, and why they would have saved the details by installation. The
[MVP plan](docs/plan.md) defines the proposed workflows and release checks.
The [architecture](docs/architecture.md) describes the data model, local storage,
and validation for document import and backup restore.
