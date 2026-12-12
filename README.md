# MendMap

MendMap helps you prepare a household repair request, even if all you know
today is the item's name. Your records stay in this browser.

[Open MendMap](https://mendmap.boxypaper32.chatgpt.site) ·
[Run locally](#local-setup) · [Eight-stage review](docs/project-review.md) ·
[Future roadmap](docs/roadmap.md)

## Why MendMap?

**Mend** is the goal of getting a broken item working again. **Map** describes
the connections you need to make before a call. Which number reaches support?
Which model is in the house? Which part does that ten-year warranty cover?
MendMap puts those answers and the repair history on one item page.

When a washing machine breaks, the model might be on a sticker, the purchase
date in a message and the support number on a receipt. Even a ten-year
warranty might cover only the motor. [One reported repair](docs/problem-brief.md#recorded-evidence)
informed this design. The provider decides whether the fault qualifies.

## Try a fictional repair

Choose **Explore fictional demo** and open **Laundry washer**. Find model
`007-FW`. For a control-board fault, read the one-year term beside
**Control board**. The ten-year term belongs to **Motor only**. The sample
contacts are placeholders. **Exit demo** or reload to discard demo edits.

The ten sample items, six repairs, receipt, screenshots and prices below
are fictional. Saving outside the demo writes to your browser. A downloaded
demo backup stays on your device after exit. Restoring it outside demo mode
replaces your saved household if you confirm.

**Release status, December 13, 2026.** Sites version 3 is public. Version 4
is saved with the same archive hash and has no recorded deployment.
The local fixes have **not been published**. On the public site, **Cancel**
can leave a submitted repair save or household replacement in the queue.
Wait for the result before opening another draft. Check every receipt value
for unrelated billing or payment text.
[Release evidence](docs/evidence-pack/README.md#release-recheck) ·
[Review findings](docs/project-review.md#release-decision)

## Prepare a repair request

1. Choose **Add item**, type a name and select **Save item**. Use **Edit item**
   as you find more details. Every field supports manual entry. Open **More
   details** for the part number, service link, coverage notes and component terms.
2. Open the item from **Your collection**. **Request a repair** shows saved
   phone, email and web links first, then model and part numbers, purchase
   details and warranty information. Missing facts read “Not recorded.”
   You decide what to share with the provider. MendMap never submits a ticket.
3. Pair each **Warranty term** with **Applies to**. Only the **Whole-item
   warranty end date** sets status. It stays “Within recorded period” through
   that local day, then becomes “Recorded period elapsed.” A blank date gives
   “Unknown.” The provider decides whether a repair qualifies.
4. Choose **Log repair** and enter the issue and event date. Use **Edit repair**
   to add a ticket reference, service date, outcome or actual cost to that same
   event. The timeline shows the newest event first.

The dashboard lists upcoming whole-item end dates from today onward, soonest
first. **Archive item** hides a record from the active collection and date
list while keeping its history. Open **Archived items** and choose **Return
to collection** to bring it back. The **Upcoming repairs** panel is specific
to the fictional demo. In your household, check service dates on each timeline.

In the local build, **Cancel** withdraws a repair save or backup replacement
while it is still waiting for the browser lock. A completed write has no
undo. Following a different link can leave a submitted write pending.

## Screenshots

These screenshots use fictional records from the local production build.
Open either image for a larger view. Demo dates change with the local day.

| Dashboard with nine active items and one archived item | Laundry washer ready for a support call |
| --- | --- |
| [![Demo collection with service visits and upcoming warranty dates](docs/screenshots/dashboard.png)](docs/screenshots/dashboard.png) | [![Saved support link, model and purchase facts, with separate motor and control board terms](docs/screenshots/repair-summary.png)](docs/screenshots/repair-summary.png) |

[Repair timeline](docs/screenshots/repair-timeline.png) ·
[Receipt review](docs/screenshots/document-review.png) ·
[Cost comparison](docs/screenshots/comparison.png)

## Fill gaps from a receipt or warranty

On **Add item** or **Edit item**, choose **Upload receipt** or **Upload warranty**
below the manual form. The local build skips suggestions that contain
recognized billing or payment labels. It can miss unfamiliar wording.
Check each value against the source, correct it and select only the fields
you want. **Apply selected details** updates the draft. **Save item** commits
it. Canceling import keeps the existing draft.

Try the [fictional receipt](tests/browser/fixtures/fictional-phone-receipt.png)
after typing model `009-KEEP`. Check **Use seller** and leave **Replace current
model number** unchecked. The seller becomes “Fictional Market” and the model
stays `009-KEEP`.

## Compare upfront costs

Open **Compare repair and replacement** on an item. Select one currency and
enter the total repair quote and replacement price, including expected fees.
The app calculates **replacement price − repair quote** in integer minor units.
USD 300 − USD 80 = USD 220, so repair costs an estimated USD 220 less upfront.
A negative result favors replacement and zero means equal costs. The estimate
excludes future faults, lifespan and expenses you didn't enter. Leaving the
calculator clears its inputs.

## Privacy and backups

- Records live in this browser profile's `localStorage` for the exact site
  origin (scheme, host and port). Development, preview and hosted addresses
  have separate households. Clearing site data or losing the profile can
  erase your only copy. Anyone with access to the profile may read it.
- If you see an upgrade notice, reload other MendMap tabs before saving.
  The next write migrates older item records. An old free-text term appears
  as an editable warranty row with a blank scope.
- MendMap has no account, sync service, analytics or document upload server.
  It loads reader assets from the app's origin and processes files on-device.
  Only approved fields can enter the saved item. Source documents, extracted
  text and review excerpts stay out of storage and backups. Following a
  saved contact link opens the relevant site or app.
- The public host adds a Cloudflare browser check. Its network requests
  are separate from MendMap's document reader. See the
  [live verification](docs/evidence-pack/README.md#ship) for what was observed.
- From **Household backup**, select **Download JSON backup**. Keep this
  unencrypted file private. It includes archived items, warranty terms and
  repairs. Demo exports contain only the temporary household.
- To move devices or sites, download from the old address first. At the
  destination, back up any existing household, then use **Choose backup file**
  and compare counts. **Replace household** overwrites all items and repairs.
  An empty backup clears them. Use **Cancel** before confirming to leave
  the household intact. Once you confirm, wait for the result. Leaving the
  screen cannot undo a submitted replacement.

## Local setup

Use Node.js and npm from the repository root. The verified environment was
Windows with Node.js 26.14.0 and npm 12.2.3. No API keys or backend are needed.
Use a checkout path without `#` to avoid Vite asset resolution failures.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173/`).
Use a browser with local storage and Web Locks on localhost or HTTPS.
Stop the server with Ctrl+C.

## Tests and checks

The default browser suite uses installed Microsoft Edge on Windows. On other
platforms, install Playwright Chromium first with `npx playwright install chromium`.
Stop any existing Vite preview for this project and leave port 4317 free.

```sh
npm test
npm run lint
npm run build
npm run test:browser
```

Vitest covers rules, forms and storage. Oxlint checks source code. The build
runs TypeScript and Vite. Playwright starts its own preview of the **last
build** at `http://127.0.0.1:4317`. Rebuild after edits. The suite uses
isolated fictional households for keyboard, accessibility, 320 px layout,
storage, backup and document checks.

For touch-enabled WebKit emulation, run the following in a fresh PowerShell
session after building. The last line restores the default browser selection.

```powershell
npx playwright install webkit
$env:MENDMAP_BROWSER = 'webkit'
npm run test:browser
Remove-Item Env:MENDMAP_BROWSER
```

## Continuous integration

The [CI workflow](.github/workflows/ci.yml) is configured for pushes and
pull requests opened, reopened or updated with new commits. One GitHub-hosted
`ubuntu-latest` job uses Node.js 26 and runs `npm ci`, `npm run lint`,
`npm test` and `npm run build` in order. The build runs `tsc -b` before
`vite build`. A failure stops the job.

CI requests read-only repository contents, needs no repository secrets and
doesn't retain checkout credentials. After a successful build on a push to
`main`, CI checks the HTML entry point and selected PDF and OCR assets, then
links the tested commit to the [ChatGPT Sites publishing steps](docs/deployment.md#publish-to-chatgpt-sites)
in the run summary. Playwright and publication remain separate release steps.
The [hosted main run](https://github.com/RamanandPatil/mendmap/actions/runs/49007470444)
also passed the release-instructions step. [CI evidence](docs/evidence-pack/README.md#automate)

## Deployment

See the [deployment checklist](docs/deployment.md) for the release candidate,
public repository review, live checks and rollback. The app uses root-relative
asset paths. A project subdirectory such as `/mendmap/` would need a separate
build and reader-path verification.

1. Run the setup and checks above. After the browser suite exits, use
   `npm run preview` to inspect the build locally (normally
   `http://localhost:4173/`). Stop preview when finished.
2. For an approved release, configure a static HTTPS host with the repository
   root as the working directory, `npm ci` as the install step, `npm run build`
   as the build step and `dist/` as the publish directory. Serve its contents
   at the site root. Keep `index.html`, `assets/`, `document-assets/pdf/`
   and `document-assets/ocr/` together. Serve module and worker files as
   JavaScript. Hash routes need no server-side routing.
3. On the deployed origin, use a fresh profile and fictional data. Save a
   name-only item outside demo mode and reload it. Try the receipt above and
   a labeled text PDF to check both reader paths. Download a backup, review
   its counts and cancel. Record the URL, version and results in the
   [evidence pack](docs/evidence-pack/README.md).

## Known limitations

- No automatic notifications, shared households, dedicated serial-number
  field or guaranteed offline launch. Reader assets may need a connection.
  If saving is unavailable, export readable records before changing origins.
- English OCR can miss unclear or unfamiliar labels. The reader looks for
  labeled lines like `Model number: 007-W` and dates in `YYYY-MM-DD` format.
  Use an unlocked PDF, JPEG or PNG up to 8 MiB. Only
  the first three PDF pages are read. Photos are limited to 24 megapixels
  and 12,000 pixels per side. After 45 seconds, try a smaller file or type
  the details manually.
- The collection and backup limit is 2 MiB, with up to 2,000 items, 10,000
  repairs and 100 warranty rows per item. Browser quotas can be lower.
  [Storage and validation rules](docs/architecture.md#storage-and-compatibility)

## Project notes

[Problem brief](docs/problem-brief.md) · [MVP plan](docs/plan.md) ·
[Architecture](docs/architecture.md) · [Codex instructions](AGENTS.md) ·
[Acceptance history](docs/evidence-pack/test-matrix.md) · [Review](docs/review.md)
