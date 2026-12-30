# MendMap

The [browser-only release candidate](docs/evidence-pack/browser-release.md) runs without
sign-in. Open **Where are my records stored?** beside **Household backup**
on the dashboard to review shared-profile access and data loss risks.
Before moving devices, changing site addresses or clearing browser data,
download and verify a backup. Keep readable copies private.

MendMap helps you prepare a household repair request, even if all you know
today is the item's name. MendMap saves records in this browser. The local
build can also keep a private JSON file on your device up to date.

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
`007-FW`. Look for serial number `00073-AX-9281`
beside the model. For a control-board fault, read the one-year term beside
**Control board**. The ten-year term belongs to **Motor only**. The sample
contacts are placeholders. **Exit demo** or reload to discard demo edits.

The ten sample items, six repairs, receipt, screenshots and prices below
are fictional. Saving outside the demo writes to your browser. A downloaded
demo backup stays on your device after exit. Restoring it outside demo mode
replaces your saved household if you confirm.

**Release status, December 13, 2026.** Sites version 7 is public.
Before replacing a household, you can now [review what will change](#review-a-replacement).
That release uses household format 3. The local build uses format 6 for
maintenance history. [Check compatibility before saving](#privacy-and-backups).
[Release evidence](docs/evidence-pack/README.md#sites-version-7) ·
[Review findings](docs/project-review.md#release-decision)

## Prepare a repair request

1. Choose **Add item**, type a name and select **Save item**. Use **Edit item**
   as you find more details. Type the optional **Serial
   number** after **Model number**. Leading zeroes and punctuation are kept.
   The document reader leaves the serial number alone. Open **More
   details** for the part number, service link, coverage notes and component terms.
2. Open the item from **Your collection**. **Request a repair** shows saved
   phone, email and web links first, then model, serial and part numbers, purchase
   details and warranty information. Missing facts read “Not recorded.”
   You decide what to share with the provider. MendMap never submits a ticket.
3. Pair each **Warranty term** with **Applies to**. Only the **Whole-item
   warranty end date** sets status. It stays “Within recorded period” through
   that local day, then becomes “Recorded period elapsed.” A blank date gives
   “Unknown.” The provider decides whether a repair qualifies.
4. Choose **Log repair** and enter the issue and event date. Use **Edit repair**
   to add a ticket reference, service date, outcome or actual cost to that same
   event. The timeline shows the newest event first.

### Copy a repair request

Open an item and choose **Prepare repair request**.
The draft starts with the item name. Select a **Saved issue** from that
item's timeline, or describe the problem yourself. Check only the details
you want to share. Open **Other saved details** for saved support contacts,
the support note and any ticket or actual cost for the selected repair.

Review and edit **Message**, then choose **Copy message**. Paste it into
your preferred app and decide whether to send it. If copying is unavailable,
MendMap selects the message so you can copy it manually. Text you copy can
remain on the device clipboard after you close MendMap.

While you have custom wording, **Discard edits and change details** restores
the generated text so you can adjust your choices. **Close** or Escape
discards the draft without changing the item or repair. Reopen the dialog
to pick up changes made in another tab.

### Find an item

**Search items** appears under **Your collection** once
you have an active or archived item. Type part of a name, brand, model,
serial or part number. Capitalization doesn't matter and leading zeroes
count. Results show identifiers to help distinguish items with the same
name. Matching **Archived items** open in a separate group.

Try `Fernworks` in the fictional demo. Look for the active Laundry washer
and the archived Retired desk fan. Choose **Clear** to show the full list
and return focus to the search box. Search leaves the dashboard reminders
alone. Leaving the dashboard or switching households clears the query.

### Set up recurring maintenance

Open an item, find [Maintenance schedule](docs/screenshots/maintenance-item.png)
below the repair timeline and choose **Add task**. Enter a task name,
next due date and a positive whole number of months. Add optional notes
and choose **Save task**. Each item can have several tasks.

The dashboard lists [Upcoming maintenance](docs/screenshots/maintenance-dashboard.png)
by due date, including overdue tasks. Reminders appear in MendMap only.
The app sends no notifications while closed.

- [Mark done](docs/screenshots/maintenance-done-mobile.png) starts with today.
  Choose today or an earlier completion date, add optional notes and check
  the next due date before you confirm. The interval starts on the completion
  date. Logging work older than the last completion keeps the current due date. If the
  target month is shorter, the reminder uses its last day. A monthly task
  completed on January 31, 2028 is next due February 29.
- **Reschedule** moves the next reminder to today or a later date without
  changing the interval. **View details** opens that task on its item.
- On the item, [Edit task](docs/screenshots/maintenance-mobile.png) changes
  the schedule or notes. **Pause** hides a reminder and **Resume** brings
  it back with its saved due date. **Remove** asks for confirmation.
  Archiving an item hides its reminders and keeps its tasks.

Each reminder shows the latest recorded completion. Open the item to see
[Maintenance history](docs/screenshots/maintenance-history.png) with the
newest work first. Renaming or removing a task leaves earlier names, dates
and notes intact. Log paid work separately in the repair timeline.

### Correct maintenance history

Open an item and find **Maintenance history**. Choose
[Edit](docs/screenshots/maintenance-correction.png) to correct a date or
notes, then **Save changes**. To remove a mistaken entry, choose
[Delete](docs/screenshots/maintenance-delete.png), review the entry and
confirm with **Delete completion**. Deletion is permanent.

- The current due date stays selected, including manually rescheduled dates.
  When the latest completion changes, **Next reminder** lets you choose
  the date calculated from the new latest completion and the current interval
  if it differs. Changing notes alone leaves the schedule alone.
- When deleting the only completion, review or change **Next due date**.
  The task stays scheduled. Paused tasks stay paused.
- History for a removed task remains editable. Editing it won't recreate
  the task. Changes are included in the next backup.

### Find your next service visit

**Upcoming repairs** lists visits for active items from
today onward, soonest first. Each entry shows the service date, item and
issue, plus the ticket reference when available. Select the item to open
its repair timeline below the call summary.

Use **Log repair** or **Edit repair** to choose an optional **Repair status**.
The event date keeps its place in the timeline.

| Repair status | Where to find it |
| --- | --- |
| Open | [Needs attention](docs/screenshots/repair-actions.png), even if a previous service date is still recorded. |
| Scheduled | Enter a **Service date**. The visit stays in **Upcoming repairs** through that local day, then moves to **Needs attention**. |
| Completed or Cancelled | The timeline keeps the repair and its dates. Both dashboard lists hide it. |
| Not recorded | Existing repairs keep their original behavior. Today's and future service dates appear in **Upcoming repairs**. |

Use the [dashboard actions](docs/screenshots/repair-actions.png) in either
**Needs attention** or **Upcoming repairs** to update a particular repair.

- **Reschedule** opens the service date picker. Choose today or a later
  date and select **Save date**. This sets the status to **Scheduled**
  and keeps the original event date.
- **Mark completed** opens a [confirmation form](docs/screenshots/repair-complete-mobile.png).
  Check the ticket and service date when present. Review the optional
  outcome, actual cost and currency. Leave the cost
  blank if unknown or enter zero for a free repair. Confirm with **Mark
  completed** to remove the reminder and keep the repair and its dates
  in the timeline.
- **View details** takes you to that repair in the item's timeline.
  Use **Edit repair** there to change other details, correct a past date
  or choose **Open** while waiting for a new date.

MendMap sends no notifications.

**Upcoming warranty dates** lists whole-item end dates separately.
**Archive item** hides a record from the active collection and dashboard
reminders while keeping its history. Open **Archived items** and choose
**Return to collection** to bring it back.

### Correct a long field or extra warranty row

An item or repair form shows a message beside the
first field over the limit. Each text field allows up to 8,192 characters.
Some symbols count as two. Shorten the text in place, including any details
you applied from a document. Your other edits stay in the form.

Each item can have 100 filled warranty rows. A scope or term alone counts.
Blank rows don't count. If you exceed the limit, clear both fields in a
row or use its **Remove** button. **Save item** and **Save repair** focus
the field that needs attention and open **More details** when necessary.
After correcting the problem, save again.

### Leave an item or repair form

Leaving a changed item or repair form opens **Discard
unsaved changes?** This includes details applied from a document. Choose
**Keep editing** or press Escape to return to your draft. **Discard changes**
continues the action without saving those edits. Restoring the original
values or adding an empty warranty row lets you leave without a warning.

MendMap keeps drafts in memory only. Your browser may show its own warning
on reload, closing the tab or leaving the site. Some browsers skip this
warning, especially on phones. Save before you leave.

**Add item** and **Edit item** show “Saving item…” while
a save is pending. Choose **Cancel** to withdraw the save while it waits for
the browser lock. The same rule applies to repair saves and backup replacements.
Following another link leaves the request active. Cancel cannot undo a completed save.

## Screenshots

These screenshots use fictional records from the local production build.
Open either image for a larger view. Demo dates change with the local day.

| Search results for the fictional brand Fernworks | Laundry washer ready for a support call |
| --- | --- |
| [![One active washer and one archived fan with unfiltered service visits and warranty dates](docs/screenshots/collection-search.png)](docs/screenshots/collection-search.png) | [![Saved support link, model, serial and part numbers, with separate motor and control board terms](docs/screenshots/repair-summary-serial.png)](docs/screenshots/repair-summary-serial.png) |

[Repair request preview](docs/screenshots/repair-request.png) ·
[Repair timeline](docs/screenshots/repair-timeline.png) ·
[Receipt review](docs/screenshots/document-review.png) ·
[Cost comparison](docs/screenshots/comparison.png)

## Fill gaps from a receipt or warranty

On **Add item** or **Edit item**, choose **Upload receipt** or **Upload warranty**
below the manual form. MendMap skips suggestions that contain
recognized billing or payment labels. It can miss unfamiliar wording.
Check each value against the source, correct it and select only the fields
you want. **Apply selected details** updates the draft. **Save item** commits
it. Canceling import keeps the existing draft.

When a receipt puts two clearly labeled fields on the same line, you can
[review each field separately](docs/screenshots/document-fields.png).
For example, you can use the model number and leave the seller unchecked.
If the reader skips conflicting values or cannot match warranty terms to
components, check the original and enter the missing details manually.
Recognized billing or payment labels exclude the entire line from review.

[Review dates](docs/screenshots/document-dates.png) against the printed
source before selecting them. The reader recognizes dates such as
`2026-12-14`, `14 Dec 2026`, `December 14, 2026` and `14/12/2026`.
It skips `03/04/2026` because that could mean March 4 or April 3.
If a date is unclear, impossible or conflicts with another date for the
same field, enter it manually. Any date you already typed stays in place.
Only a date explicitly labeled for the whole item can be suggested as
the warranty end date.

Each [component warranty](docs/screenshots/warranty-review.png) has its
own number, starting at 1 for each document. **Suggested scope 2** and
**Suggested warranty term 2** belong together. Check **Use warranty
term 2** to add that pair. You can leave the scope blank.

If a selected term is empty, **Apply selected details** keeps the review
open and focuses the first missing term. Fill it in or uncheck that row,
then apply again. Your edits and selections stay in the review until
you apply or cancel. Component terms never set the whole-item end date.

Try the [fictional receipt](tests/browser/fixtures/fictional-phone-receipt.png)
after typing model `009-KEEP`. Check **Use seller** and leave **Replace current
model number** unchecked. The seller becomes “Fictional Market” and the model
stays `009-KEEP`.

## Review repair spending

On the dashboard, **Household spending** covers active items across all
years. It stays the same when you search the collection. Choose **View
spending report** for a [breakdown by item](docs/screenshots/household-spending.png)
or see the [narrow layout](docs/screenshots/household-spending-mobile.png).

- Pick an **Event year** to group repairs by when the issue was recorded.
  A later service date does not move the repair into another year.
- Check **Include archived items** to count their repairs too. **Items
  repaired** counts distinct items with at least one matching repair entry,
  including open repairs and those without costs.
- Under **Sort items by**, choose a currency to see the highest recorded
  spending first. Other currencies remain visible in separate totals.
  Items without an amount in the selected currency follow recorded zeroes.
- Open an item for its complete timeline. Use **← Household spending** to
  return to the filtered report, even after editing the item or using the
  calculator. If an edit moves the last repair out of the selected year,
  the report stays on that year. Choose **All years** to see every year.
  Reloading or switching households resets the report controls.

Open an item and find [Repair spending](docs/screenshots/repair-spending.png)
above its timeline. The summary adds the **Actual cost** saved on each
repair, regardless of status. It shows a separate total for each currency.
Use **Edit repair** to add or correct an amount.

For example, four repairs with INR 3,500, INR 5,000, zero and one blank
cost show INR 8,500.00 across three recorded costs. A zero records a free
repair. A blank means the cost is missing. If every cost is blank, the
summary says **No costs recorded**. Calculator estimates stay separate.

## Compare upfront costs

Open **Compare repair and replacement** on an item. Select one currency and
enter the total repair quote and replacement price, including expected fees.
The app calculates **replacement price − repair quote** in integer minor units.
USD 300 − USD 80 = USD 220, so repair costs an estimated USD 220 less upfront.
A negative result favors replacement and zero means equal costs. The estimate
excludes future faults, lifespan and expenses you didn't enter. Leaving the
calculator clears its inputs.

### Compare individual charges

Choose **Detailed cost breakdown** when you have separate charges. Enter
at least one repair amount and the **Product price**. Leave unused fees
blank. Enter zero for a free option. If the product price includes
delivery, leave **Delivery** blank to avoid counting it twice.

| Repair | INR | Replacement | INR |
| --- | ---: | --- | ---: |
| Spare parts | 3,500 | Product price | 18,000 |
| Labour | 800 | Delivery | 500 |
| Technician visit | 300 | Installation | 1,000 |
| **Repair total** | **4,600** | **Replacement total** | **19,500** |

In this [example](docs/screenshots/itemized-comparison.png), the repair
costs an estimated INR 14,900 less upfront. On [narrow screens](docs/screenshots/itemized-comparison-mobile.png)
the replacement fields follow the repair fields. Only the visible mode
contributes to the estimate. Switching modes keeps both sets of inputs
until you leave. Changing currency rechecks decimal places without
converting amounts. Estimates stay out of repair history, spending and backups.

### Compare two repair quotes

Choose **+ Add another repair quote** in either mode. Your first estimate
becomes **Quote A**. Enter **Quote B** as a total or, in detailed mode,
enter at least one charge for each quote. Use one currency throughout.

The calculator shows **Quote A − Quote B** even without a replacement
price. A positive difference means Quote B costs less upfront. Enter a
replacement price once to see **replacement − Quote A** and
**replacement − Quote B**. In detailed mode, entering delivery or
installation makes the product price required. Enter zero for a free
product. A missing or invalid amount hides only the
comparisons that depend on it.

In the [two-quote example](docs/screenshots/two-quotes.png), Quote B
(INR 3,800) costs INR 800 less than Quote A and INR 15,700 less than
replacement. On [small screens](docs/screenshots/two-quotes-mobile.png)
the three groups stack vertically. **Remove Quote B** clears its entries
in both modes and keeps Quote A and the replacement amounts. Leaving the
calculator clears everything you entered there.

## Privacy and backups

- Records live in this browser profile's `localStorage` for the exact site
  origin (scheme, host and port). Development, preview and hosted addresses
  have separate households. Clearing site data or losing the profile can
  erase your only copy. Anyone with access to the profile may read it.
- MendMap reads older items and version 2 backups with a blank
  serial number. An old free-text term appears as an editable warranty row
  with a blank scope. Reload other MendMap tabs before saving. The next
  successful write upgrades older households to format 6. Version 2 and 3
  backups restore with repair status left unset. Version 4 preserves statuses.
  Versions 2 through 4 start with no maintenance tasks. Version 5 keeps
  existing schedules. None of these versions contains maintenance history.
  Check the restore preview for tasks and completions that would be removed.
- **Builds that only support format 5 or earlier cannot read format 6.**
  Keep a copy of your original backup if you need it for an older build.
  MendMap exports format 6 even before you save an edit. Exporting
  alone leaves the stored household unchanged.
- MendMap has no account, sync service, analytics or document upload server.
  It loads reader assets from the app's origin and processes files on-device.
  Only approved fields can enter the saved item. Source documents, extracted
  text and review excerpts stay out of storage and backups. Following a
  saved contact link opens the relevant site or app.
- The public host adds a Cloudflare browser check. Its network requests
  are separate from MendMap's document reader. See the
  [live verification](docs/evidence-pack/README.md#ship) for what was observed.
- From **Household backup**, select **Download JSON backup**. Keep this
  unencrypted file private. It includes saved serial numbers, archived items, warranty terms and
  repairs. Demo exports contain only the temporary household.
- To move devices or sites, download from the old address first. At the
  destination, back up any existing household, then use **Choose backup file**
  and compare counts. **Replace household** overwrites all items and repairs.
  An empty backup clears them. Use **Cancel** before confirming to leave
  the household intact. Once you confirm, wait for the result. Leaving the
  screen cannot undo a submitted replacement.

### Verify a downloaded backup

In the local build, open **Household backup** and select **Verify backup**
beside **Download JSON backup**. Use **Choose file to verify** to open the
copy you saved. This read-only check runs on your device. It leaves your
household, snapshots and connected file alone. In the demo, the comparison
uses only the fictional household.

- **Verified and up to date** means the file matches all saved items,
  archived items and repairs at the time of the check.
- **Valid but different** means the file is readable. The
  [record comparison](docs/screenshots/verify-backup.png) shows how many
  items and repairs differ, match or exist on only one side. It cannot tell
  which copy is newer.
- **Invalid backup** means the file failed validation. Check the reason
  shown and try another MendMap JSON file.

For a valid file, check the format version, counts and repair links. If
browser storage is unavailable, MendMap can validate the file without
confirming a match. If another tab changes your records, choose the file
again. Close the dialog with **Close** or Escape. A successful check
applies only to the file you selected.

### Inspect individual differences

In the local build, choose **View differences** below the counts when a
verified file, restore file or history snapshot differs from your household.
Use **Show records** to filter the list. It starts with differences only.
You can also review unchanged records. **Previous** and **Next** move
through ten records at a time.

Open an item or repair to [compare saved values side by side](docs/screenshots/backup-differences.png).
**Current household** shows what you have now. **Backup** shows the selected
copy. For changed records, check the fields that differ. Warranty scopes
and terms stay together and actual costs include the currency. **Blank**
means an empty field. **Absent** means the entire record is missing on
that side. Use the record ID to distinguish entries with the same name.

Only one record opens at a time. Choose **Hide differences** to conceal
the list again. Reviewing a row never selects it for restore. Confirming
a replacement still replaces the entire household.

### Recover one missing item

In the local build, you can bring back an item and all its linked repairs
without replacing newer records. For example, if an older backup contains
a missing dryer, you can recover its service history and keep the washer
you added yesterday.

1. In **Household backup**, use **Choose backup file** or **Preview** a
   snapshot under **Backup history**.
2. Select **View differences** and open an **Added** item. Check the
   record ID if two items have the same name.
3. Choose **Recover this item**. Check the archive status and number of
   linked repairs in the [confirmation](docs/screenshots/recover-item.png).
   Choose **Confirm recovery** to open the recovered
   item, or **Cancel** to return to the comparison.

Recovery preserves the original IDs and archive status. It adds the item
and its repairs together. An ID conflict or a household limit blocks the
whole recovery. If the household or snapshot changes, preview it again.
You cannot overwrite an existing item through individual recovery.
**Verify backup** remains read-only.

With history on, MendMap saves a recovery snapshot first. A connected JSON
file updates after recovery. Disconnect it first to keep its previous contents.

### Recover one missing repair

If an item is still in your household but one service visit is missing,
you can bring back just that visit in the local build.

1. In **Household backup**, choose a JSON backup or preview a history
   snapshot. Select **View differences**, set **Show records** to **Added**
   and open the missing repair.
2. Choose **Recover this repair**. In the [confirmation](docs/screenshots/recover-repair.png),
   check the current linked item, repair ID, event and service dates,
   actual cost and ticket reference.
3. Choose **Confirm recovery** to open the item. The repair appears on
   its timeline by event date, newest first. **Cancel** or Escape returns
   to the comparison.

MendMap matches the original item ID even if you renamed or archived the
item. A matching name alone is insufficient. If the item is missing,
[recover the item with its repairs](#recover-one-missing-item). An ID
already in use, a stale preview or a collection limit blocks recovery.
The item and all other repairs stay unchanged. The same recovery snapshot
and connected file settings apply as for item recovery.

### Review a replacement

Choose a backup file to see a [restore preview](docs/screenshots/restore-preview.png)
under **What will change**. Compare the numbers of items and repairs that
will be added, changed, removed or left unchanged. Even equal totals can
hide removals. Records match by ID, so two items with the same name can
count as one removal and one addition. The item counts include archived
items. Moving an item into or out of the archive counts as a change.

If another tab saves a change before replacement, MendMap stops the
restore. Choose the file again and review the updated comparison.

### Keep a JSON file up to date

Open **Household backup** outside the demo. In a
supporting desktop browser such as Chrome or Edge, use **Automatic file
backup** to keep one readable, unencrypted copy on your device.

1. Choose **Download JSON backup** and keep the file somewhere private.
   You can also start with an empty `.json` file.
2. Choose **Connect JSON file**, select that file and allow read and write
   access. MendMap accepts an empty file or a backup matching the saved
   household. A different or invalid file stays untouched.
3. Wait for **Backup up to date** before closing the tab. The dashboard
   shows the filename and **Manage backup**. **Last confirmed write**
   appears after MendMap writes and verifies the file. Connecting an
   already matching copy requires no write.

Saving an item or repair, changing archive status or confirming a restore
updates the connected file. **Disconnect file** before restoring if you
want to preserve the previous copy. Disconnecting stops updates and leaves
the file on disk. You can then connect another file.

If permission expires or a write fails, the browser save still stands.
Use **Retry backup** to grant access or try again. If another app changed
the file, MendMap stops updating it. Disconnect, keep that file and either
connect a fresh download or restore the changed file after reviewing it.

**To recover after losing browser data**, use **Choose backup file**,
review the counts and confirm **Replace household**. Connect that file
again after restoring. A connected file holds a single snapshot. Keep
separate copies to protect against accidental replacement or device loss.
There is no cloud sync. Where direct updates are unavailable, the manual
download and restore controls still work.

### Keep recovery snapshots

In the local build, open **Household backup** outside the demo. Under
[Backup history](docs/screenshots/backup-history.png), choose **Turn on
history**. This setting starts off. It works independently of the connected
JSON file.

- Choose **Save snapshot** to keep the current household before making
  edits. Everyday edits do not create snapshots. With history on, MendMap
  also saves the current household before each restore, including when you
  recover one repair or item. If it cannot save that copy, the restore stops. Check
  storage space and site permissions, then retry.
- The list holds the five newest snapshots. An exact match with the latest
  copy reuses it. A sixth different copy removes the oldest. Each row
  shows the local date, time and counts, including archived items.
- Choose **Preview** to compare a snapshot with the current household.
  **Replace household** confirms the full replacement and also updates
  any connected JSON file. **Cancel** leaves the household intact.
- **Download** requests a readable JSON copy. Check that it was saved and
  keep it private. **Delete** asks for confirmation before removing just
  that snapshot. **Turn off history** stops new snapshots and keeps the
  existing ones available.

Snapshots are unencrypted and local to this browser profile and site.
Clearing site data removes them. Keep a separate file outside the browser.

### If MendMap cannot open your household

**Do not clear MendMap site data.** This browser profile may contain your
only copy. MendMap offers two kinds of help.

- **Browser storage unavailable** means MendMap could not access the
  browser's storage. Check whether the site can store data, then return to
  the same profile and site address and choose **Retry**.
- **Saved records unavailable** means MendMap found data it could not
  open. Choose **Retry** to read it again. If a newer version saved the
  records, try that version in the same profile at the same address.

Retry only reads the household. If it still fails, open **Recover from a
JSON backup** for instructions. With a saved backup, open a compatible
version of MendMap in a separate browser profile with storage enabled.
Outside the demo, open **Household backup** and use **Choose backup file**.
Verify that the destination shows zero items and repairs and that the
incoming counts match your backup. Choose **Cancel** if unsure. Otherwise
choose **Replace household**, then reload and check the recovered records.
This restores the backup in the separate profile. Keep the original intact.
MendMap has no cloud copy and cannot recreate edits missing from the backup.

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
type-checks the app, Vite configuration, Playwright configuration and browser
tests before Vite creates the production bundle.

Run `npm run typecheck:browser` to check just the Playwright configuration
and TypeScript files under `tests/browser/` and their imports. This works
without a browser installation, preview server or production build.

With `npm run test:browser`, Playwright starts Vite to preview the **last
build** at `http://127.0.0.1:4317`. Rebuild after edits. The suite uses
isolated fictional households for keyboard, accessibility, 320 px layout,
storage, backup and document checks.

To use the same Chromium headless shell as CI, run the following after
building in a fresh PowerShell session. On Linux runners, include
`--with-deps` in the install command to install system libraries.

```powershell
npx playwright install --only-shell chromium
$env:MENDMAP_BROWSER = 'chromium'
npm run test:browser -- --forbid-only
Remove-Item Env:MENDMAP_BROWSER
```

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
pull requests opened, reopened or updated with new commits. The `checks`
job uses Node.js 26 on Ubuntu and runs `npm ci`, `npm run lint`,
`npm test` and `npm run build` in order. The build runs `tsc -b` before
`vite build`. A type error in a browser test stops the job before bundling.

On pull requests and pushes to `main`, the `chromium` job waits for
`checks` to pass. It installs locked dependencies and Chromium on a fresh
Ubuntu runner, builds the app and runs the full Playwright suite. A failed
test or a committed `test.only` fails the job. Feature branch pushes skip
this job to avoid running the suite twice for the same PR update.

CI requests read-only repository contents, needs no repository secrets and
doesn't retain checkout credentials. After Chromium passes on a push to
`main`, CI checks the HTML entry point and selected PDF and OCR assets, then
links the tested commit to the [ChatGPT Sites publishing steps](docs/deployment.md#publish-to-chatgpt-sites)
in the run summary. Touch-enabled WebKit and publication remain manual release steps.
See the [Chromium failure and recovery checks](docs/evidence-pack/README.md#chromium-browser-checks)
and the [earlier CI evidence](docs/evidence-pack/README.md#automate).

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

- No automatic notifications, shared households or guaranteed offline launch.
  Reader assets may need a connection.
  If saving is unavailable, export readable records before changing origins.
- English OCR can miss unclear or unfamiliar labels. The reader looks for
  labeled lines like `Model number: 007-W` and [dates with a four-digit
  year](#fill-gaps-from-a-receipt-or-warranty).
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
