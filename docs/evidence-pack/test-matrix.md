# MendMap verification history

## December 13 recheck

**December 13, 2026 · Windows, Node 26.14.0, npm 12.2.3.** Compared the
baseline at `e49ff96` with the working tree after the three [review fixes](../project-review.md#findings-and-fixes).
Both builds used Vite 8.4.2. Playwright 1.65.2 ran isolated fictional
households against the production preview, one worker, zero retries,
320 × 700 CSS pixels, en-US, Asia/Kolkata and reduced motion.

| Check | Before changes | Local candidate |
| --- | --- | --- |
| `npm test` | 57/57 across seven files | 58/58 across seven files |
| `npm run lint` and `npm run build` | Passed | Passed. TypeScript and Vite produced 220 files, 20,179,176 bytes. |
| `npm run test:browser` in Edge | 25/25 in 31.3 s | 28/28 in 35.9 s |
| Same suite with `MENDMAP_BROWSER=webkit` | 25/25 in 34.0 s | 28/28 in 44.7 s with touch enabled |
| JPEG, PNG, scanned PDF time to review | Desktop measurements only | Edge 860, 883, 902 ms. WebKit 921, 940, 1,539 ms. One observation per fixture and engine. |

**Cases missed by the original suite.** Temporary probes reproduced all
three behaviors in Edge and WebKit on the original build. With a held Web
Lock, confirming an empty restore and then pressing Cancel still emptied the
household. A canceled repair save wrote the repair and closed a newer draft.
A text PDF with a payment label on the seller line displayed the combined
value. The checkbox started unchecked. Selecting the seller, applying and
saving persisted both parts.

The two new [lock regressions](../../tests/browser/acceptance.e2e.ts)
failed against the original build in Edge. Both passed after the cancellation
fix. The [PDF regression](../../tests/browser/document-import.e2e.ts) then
failed with three choices instead of the one clean model. After filtering
mixed lines, the final suites passed all three cases. The download matched
the stored JSON. The [parser test](../../src/documentSuggestions.test.ts)
also checked that a skipped line cannot join two warranty details.

**Independent build.** Copied tracked working files, including local edits,
to an empty temporary directory. `npm ci --no-audit --no-fund --prefer-offline`
installed 132 packages. npm blocked Tesseract's optional OpenCollective
postinstall. Lint, all 58 tests and the production build passed there.
All 220 output files matched the browser-tested build by SHA-256.
The entry script `index-BtGQToVG.js` hashed to
`1a304fffd0f0b7786ec081b04e9325f72e000c5f7ea7fca9acd95bf47e274af4`.
The reader `readDocument-DO1nmplV.js` hashed to
`44364cc07210e23b1db4ab1760994848df60724ce9c1a0fbf88bd289389c92d8`.

The separate `npm audit --package-lock-only --fetch-retries=0` returned
zero known vulnerabilities after a retry with registry access. Sandbox DNS
blocked the first call. The lockfile did not change. An additional TypeScript
check of the Playwright config and both browser test files passed using
`--ignoreConfig --noEmit --target es2023 --module esnext --moduleResolution bundler --types node --skipLibCheck`.

**Documentation.** Checked 228 local links and image references across 11
Markdown files, including 81 heading anchors. All resolved. Matched the
six npm scripts to the README and inspected all five screenshots against
the UI labels and fictional data. `git diff --check` passed.

**Accessibility and limits.** Keyboard, error focus, native locks, reload,
sibling tabs, reduced motion and reflow checks passed. No axe violations on
the tested paths. Both engines left the decorative arrow's contrast
incomplete. Recalculation from the CSS gave 8.71 to 1 for the link on its
sheet, 5.38 to 1 for muted text on sage and 8.80 to 1 for white on green.
No new physical device, TalkBack, VoiceOver or non-Windows Chromium run.
See the [owner report](#physical-phone-verification) and the
[separate public asset checks](README.md#release-recheck).

## Document stage verification

**December 12, 2026 · Local source `4f8d974`.** Windows, Node.js 26.14.0,
npm 12.2.3, Vitest 5.1.2 and Vite 8.4.2. The tests used fictional data.
Browser runs used the local production bundle, one worker, zero retries,
320 × 700 CSS pixels, Asia/Kolkata, en-US and reduced motion.

| Command or check | Observed result |
| --- | --- |
| `npm ci` | Installed 132 packages from the lockfile in a fresh copy of tracked files. npm blocked the optional Tesseract fundraising postinstall. No script approval was needed for the build or OCR tests. |
| `npm run dev` | Vite started on localhost port 5173 and served the MendMap HTML and development entry point. |
| `npm test` | 57 passed in seven files in 6.64 s in the checkout. The isolated copy also passed all 57. |
| `npm run lint` | Oxlint exited 0 in the checkout and the independent clean copy. |
| `npm run build` | TypeScript and Vite passed in both. Vite transformed 40 modules and copied 209 static items. Inspected the production HTML, JS, CSS, PDF worker, PDF resources, OCR worker, cores and English model in `dist/`. |
| `npx playwright install chromium` and `npx playwright install webkit` | Both exited 0 with matching browsers already cached. The non-Windows default Chromium run was not exercised. |
| `npm run test:browser` | Installed Microsoft Edge passed 25/25 in 32.1 s. Playwright launched its own production preview on loopback port 4317. |
| Same command after `$env:MENDMAP_BROWSER = 'webkit'` | Touch-enabled WebKit passed 25/25 in 39.8 s. `Remove-Item Env:MENDMAP_BROWSER` cleared the override. |
| `npm run preview` | Localhost port 4173 returned HTTP 200. A separate fresh Edge profile exercised the README examples and captured the [screenshots](README.md#document). |
| `git diff --check` and `git diff --check main` | Passed for working changes and the branch comparison. |
| Documentation checks | Resolved 117 relative link and image references across eight Markdown files, including 25 heading anchors. Inspected all five screenshots and matched the six documented npm scripts to `package.json`. |

### Feature checks

| Area | Evidence from the current checkout |
| --- | --- |
| Item, warranty and repair | [App](../../src/App.test.tsx), [acceptance](../../src/acceptance.test.tsx), [history](../../src/history.test.tsx) and [browser](../../tests/browser/acceptance.e2e.ts) cases covered name-only entry, editing, contacts, date boundaries, scoped terms, archive and return, timeline updates and the temporary demo. The preview showed nine active demo items and one archived item. Upcoming repairs disappeared on exit. |
| Cost estimate | [Calculator tests](../../src/calculator.test.tsx) and the preview confirmed the signed difference. The example USD 300 minus USD 80 displayed USD 220 lower estimated upfront cost for repair. |
| Save and restore | [Backup cases](../../src/backup.test.tsx) exercised round trips, legacy data, stale previews, failed writes and empty replacement. Browser cases covered real locks, late saves, reload, sibling tabs and keyboard confirmation. The additional preview check downloaded a one-item backup, reopened it and canceled without losing the item. |
| Document review | [Import cases](../../tests/browser/document-import.e2e.ts) exercised text and scanned PDFs, JPEG, PNG, explicit replacement, rejected files, cancellation, reader load failure and timeout. In the README receipt example, selecting only the seller saved “Fictional Market” and model `009-KEEP` survived reload. |
| Data boundaries | The monitored import cases saw same-origin GET requests without bodies. The PDF case checked that unselected brand and fictional billing and payment markers stayed out of storage and that downloaded JSON matched storage. These observations apply to the tested flows. |
| Accessibility | Keyboard, focus recovery, reflow and automated accessibility assertions passed. Both engines reported an incomplete axe contrast calculation for the empty dashboard's decorative arrow. The [earlier inspection](../review.md#earlier-issues) records the color check. Emulation cannot verify handset speech or native picker interaction. |

**Run notes.** An initial sandbox temp path contained `#` and broke Vite
asset resolution. An intermediate copy under ignored test output hid files
from Oxlint and doubled test discovery in the parent. The totals above use
the clean reruns. Sandbox Edge launches exited before the tests could run,
and an earlier preview held Vite's project lock. After stopping those
processes, both suites ran outside the sandbox, one at a time. No app or
test changes were needed. No hosted release or physical-device check was
performed in this run.

## Test stage · December 10, 2026

The tables below preserve the results at each stage. The December 11 review
records issue dispositions, browser runs and the owner's completed TalkBack
and mobile feature test on the published site. [Review report](../review.md)

**Initial acceptance run.** All 54 Vitest cases passed. The production browser suite passed 13 of 17 cases and exited with four failures. Two concerned error recovery and two concerned the planned document importer. The acceptance criteria come from the [MVP plan](../plan.md#success-criteria) and [failure and verification requirements](../architecture.md#failure-and-verification).

## Run record

| Command | Result |
| --- | --- |
| `npm test` before adding coverage | 41 passed in 5 files, 0 failed. |
| `npm test` with the new cases | 54 passed in 6 files, 0 failed or skipped, 6.31 seconds. Exit 0. |
| `npm run lint` | Oxlint exited 0. |
| `npm run build` | TypeScript and Vite exited 0. Vite transformed 30 modules. |
| `npm run test:browser` against that build | 17 executed, 13 passed, 4 failed, 0 skipped, 0 retries, 46.4 seconds. Exit 1. |

Windows, Node 26.14.0, Vitest 5.1.2, jsdom 31.0.1, Playwright 1.65.2, axe-core 4.14.1 and headless Edge 159.0.4402.48. Browser tests used fresh contexts, fictional records, a loopback production preview, a 320 × 700 CSS pixel viewport, Asia/Kolkata time and the reduced-motion preference. Vitest uses a Web Locks shim. Edge exercised native storage and locks.

The first browser run passed 9 of 14 cases. In addition to the four product failures, a restore assertion matched two status regions during navigation. Targeting the actual restore announcement fixed the test. The next run passed 12 of 16, including restore, full-field editing and local leap-day rollover. The final run added cross-tab storage deletion. The four product failures reproduced in all three runs.

## Acceptance matrix

| Flow | Exercise and expected result | Observed result |
| --- | --- | --- |
| Manual entry and call preparation | Add by name, reopen, type every manual field, change every field, read saved contacts and identifiers from the summary. | **Pass.** Keyboard name-only save worked. Real reload retained leading zeroes. Full-field Add/Edit preserved both scoped rows and exposed the four saved contact links. |
| Empty and missing records | Start fresh, open a name-only item with no contact or repairs, then visit a deleted item's link. | **Pass.** Dashboard offered Add, dates and timeline explained their empty states, missing warranty read “Unknown,” and the stale link offered a working return to the dashboard. Corrupt storage showed a retryable error and preserved the stored bytes. |
| Date boundaries and warranty status | Include the end date, expire the next local day, reject impossible dates, sort upcoming dates, keep unknown and elapsed items in the collection. | **Pass.** Tests covered December 31 to January 1, invalid month/day values, the 2000/2100 leap-year distinction, and February 29 to March 1 on an open dashboard while UTC was still February 29. |
| Scoped and legacy warranties | Preserve legacy wording and identifiers through an edit, export and restore. Edit one scope independently and clear the whole-item date. | **Pass.** The restored Week 1 fixture matched the expected model, part, ID and verbatim term including surrounding spaces. After changing one scope and clearing the date on the manual form, the other scope retained its term, status became “Unknown,” and the upcoming list was empty. |
| Repair timeline | Create a second dated repair, update the earlier outcome and cost, reload and check both IDs, details and order. | **Pass.** Earlier entry updated in place, later entry remained intact, newest event appeared first. Browser keyboard save returned focus to the triggering timeline control. |
| Calculator | Compare 80 with 300, zero, equal, reversed, fractional, missing, malformed and out-of-range amounts. | **Pass.** Correct signed difference, lower/equal explanation, no result for invalid input. Checked 0-, 2- and 3-decimal currencies at 999,999,999,999 minor units and one unit over. Calculation left the household intact. |
| JSON export and restore | Round-trip all fixture fields and IDs, including archived item, scoped terms and linked repair. Preview counts before replacement. | **Pass.** Vitest round-tripped the exported bytes. Edge opened the chooser by keyboard, displayed both counts, canceled, then confirmed an empty replacement. Playwright supplied the selected file. |
| Invalid JSON imports | Try malformed/oversized JSON, bad fields and types, duplicate IDs, unknown version, broken parent, invalid dates, contacts or costs. Follow a valid preview with a bad file. | **Pass.** Validation rejected the fixtures. The UI discarded the old confirmation, showed an error, preserved the current collection and accepted a fresh selection. Stale preview and simulated quota failures also preserved records. |
| Persistence, demo and archive | Reload changes, reject stale writes, migrate legacy records, archive and restore an item, exit a temporary demo. | **Pass.** Reopened records matched saved data. Archived items dropped out of upcoming dates and could be returned. Demo edits stayed isolated. Existing tests exercised no-lock and failed-write recovery. |
| Data deletion | Cancel an empty restore, confirm it, reload, revisit the old route. Clear local storage in an isolated origin with a second tab open. | **Pass.** Cancellation kept the item and repair. Confirmation persisted zero items and repairs. Clearing storage removed the sibling tab's item view and the reloaded profile showed the first-item prompt. Individual permanent deletion has no dedicated UI. |
| Keyboard and labels | Tab to skip link, Add/Edit, More details, saved phone, repair editor, comparison and backup. Check named controls, native required validation, route focus, save/status messages. | **Pass on these paths.** The skip link showed an outline, headings received route focus, blank-name submission focused the required input, repeated warranty fields had row names, and repair save restored focus. Accessibility assertions inspected the DOM and browser accessibility semantics. |
| Item and repair validation | Submit an invalid support website or actual repair cost. Identify the field, preserve the draft and move focus to the error. | **Fail in both forms.** Both displayed an alert and retained the draft and stored data. Neither focused the invalid input or exposed the error as its accessible description. |
| Contrast | Run WCAG 2/2.1 A and AA axe checks in eight states. Check normal text against 4.5:1. | **Zero automated violations, one incomplete contrast result.** Axe could not evaluate the decorative arrow on the empty dashboard's Add link. Its inherited link color on the sheet calculates to 8.71:1. Muted text on sage calculates to 5.38:1 and white primary-button text on green to 8.80:1. These ratios use stylesheet colors and relative luminance. |
| Reduced motion and narrow layout | Inspect the empty/populated dashboards, expanded Add/Edit forms, item with a long service URL, repair editor, calculator error and restore preview. | **Pass in all eight states.** Root scroll width was 320 CSS pixels. With reduced motion enabled, the checked elements had no CSS animation, positive transition duration or smooth scrolling. |
| Receipt and warranty imports | Find both upload actions on Add and Edit. Review and confirm only selected fields. | **Fail on both routes.** Neither exposes the receipt or warranty action. Document processing, review and failure recovery are blocked at entry. |

## Reproducing the four failures

1. **Edit item.** Under More details enter `ftp://example.invalid` as the support website and save by keyboard. The form displays the HTTP(S) instruction. The website input is inactive and its accessible description is empty.
2. **Edit repair.** Enter `-1` as the actual cost and save by keyboard. The nonnegative-cost alert appears. The cost input is inactive and its accessible description is empty.
3. **Add item.** Inspect the manual form including More details. Both Upload receipt and Upload warranty are missing.
4. **Edit item.** Repeat with a saved fictional washer. Both upload actions are missing here too.

## Verification gaps at the initial run

- Document imports still need fictional text PDF, scanned PDF, JPEG and PNG trials, including unsupported, encrypted and unreadable files. Conflicts, partial extraction, component-only coverage, correction, cancellation, persistence of confirmed fields only, and document-data network isolation could not be exercised.
- Physical-phone OCR runtime, cancellation, touch layout and manual recovery remain open. The viewport check used desktop Edge emulation. Screen-reader speech, announcement timing, OS file-picker navigation and other browser engines were not tested.

The executable cases are in the [browser suite](../../tests/browser/acceptance.e2e.ts), [additional rule and UI tests](../../src/acceptance.test.tsx), [item rules](../../src/items.test.ts), [app workflows](../../src/App.test.tsx), [timeline tests](../../src/history.test.tsx), [calculator tests](../../src/calculator.test.tsx) and [backup tests](../../src/backup.test.tsx).

## Follow-up

The two form errors now focus and describe the invalid field. Add and Edit
offer both upload actions. The four original failing Edge cases passed on
the production build.

| Check | Follow-up result |
| --- | --- |
| Vitest | 56 passed in 7 files, 0 failed or skipped, 6.70 seconds. |
| Production Edge | 20 passed, 0 failed or skipped, 30.5 seconds. |
| Edge import rerun | 3 passed, 0 failed or skipped, 13.8 seconds, after the fixture entry assertions changed. |
| Touch-enabled WebKit | 17 passed, 3 failed, 0 skipped, 38.0 seconds. Imports and form validation passed. Two keyboard paths and the sibling-tab deletion check failed. |
| Lint and build | Oxlint and the TypeScript/Vite build exited 0. |
| Text PDF and review | Opened the chooser by keyboard, reviewed the conflicting saved model, deliberately selected a replacement, corrected a seller, and skipped an unapproved brand. The downloaded JSON matched browser storage and contained only approved fields. |
| Scanned PDF, JPEG and PNG | All three reached review. The measured time from file selection was 908 ms, 856 ms and 848 ms respectively on desktop Edge at a 320 px viewport. The illegible model preserved the draft identifier. The motor-only term left the whole-item end date empty. |
| Recovery and privacy | Canceling during processing and Escape during review preserved the draft. Unsupported, broken, password-protected, and blank files produced separate recovery messages. Browser request monitoring observed only same-origin GETs with no request body during the exercised imports. |
| Accessibility | The review dialog fit at 320 CSS pixels and had zero axe violations. Its heading took focus, the keyboard could select, correct and apply details, and focus returned to the file input. The decorative arrow on the empty dashboard still needed the stylesheet contrast check recorded above. |

The first import verification exposed an incorrect production asset directory
and an error handler that incorrectly reported an invalid file as a timeout.
After those fixes, OCR and invalid-file recovery passed. The privacy test
measures import traffic before the separate backup download.

The WebKit run used touch and mobile viewport emulation at 320 × 700 CSS
pixels on Windows. Keyboard traversal to **Skip to content** and to **Cancel**
on backup preview failed across runs. The sibling-tab test was intermittent.
On a failing run, an open sibling tab retained the prior item view after
origin storage was cleared. A trial with Option-style Tab navigation and a
storage reread on focus did not resolve the failures. Safari desktop keyboard
settings can change which elements Tab reaches. [Apple Safari keyboard shortcuts](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac)

Two earlier WebKit runs exposed intermittent programmatic name entry in the
test harness. The cancel test found an empty name, and the OCR test in a
different run timed out at **Edit item** because the fixture's Add form
still had a blank required name. All three import tests now enter the name
by keystroke and assert its value before continuing.

Physical-device OCR runtime and recovery, screen-reader speech and announcement
timing, and operating-system file-picker navigation still require manual
verification. Browser fixture timings represent this Windows machine. The
password-protected fixture is a fictional one-page blank PDF generated with
pypdf solely for the rejection check.
[Document browser tests](../../tests/browser/document-import.e2e.ts) ·
[Extraction rule tests](../../src/documentSuggestions.test.ts)

## WebKit regression verification

| Original failing flow | Production change | Focused verification |
| --- | --- | --- |
| Reach Skip to content and complete Add/Edit, repair and comparison by keyboard | A native-link probe showed that WebKit reached anchors with explicit `tabIndex={0}`. MendMap now uses that setting on navigation and contact links. Saving or canceling a repair returns focus after the editor closes and the triggering button is enabled. | 5/5 passed using Tab and Enter. The walkthrough verified the skip target and focus after both repair saves. |
| Cancel and confirm an empty backup by keyboard | The backup Cancel link participates in the same tab order. | 5/5 passed. Cancellation kept the household. Confirmation cleared it and the old item route became unavailable. |
| Reflect a storage clear in an open sibling tab | The app subscribes during the layout effect and immediately rereads the collection, covering writes between the initial read and subscription. | 5/5 passed. The sibling displayed Page unavailable without refocusing or reloading it. Reloading the originating tab also showed the deletion. |

On the original production build, all nine executions failed when the three
cases ran three times each. The first fixes passed six of nine. Reaching the
repair editor exposed a second keyboard issue in all three walkthroughs:
focus did not return to Log repair. Moving focus restoration from an animation
frame to the editor's layout effect resolved it. The final runs used the
original acceptance tests with zero retries.

| Final check | Exact result |
| --- | --- |
| Three WebKit regressions, five repetitions each | 15 passed, 0 failed, 0 skipped in 31.0 s. Exit 0. |
| Full touch-enabled WebKit suite, 320 × 700 CSS px | 20 passed, 0 failed, 0 skipped in 29.2 s. Exit 0. |
| Full production Edge suite, 320 × 700 CSS px | 20 passed, 0 failed, 0 skipped in 27.9 s. Exit 0. |
| Vitest | 56 passed in 7 files, 0 failed, 0 skipped in 6.79 s. Exit 0. |
| Oxlint, TypeScript/Vite build, and whitespace check | Each exited 0. Vite transformed 39 modules. |

The empty dashboard's decorative arrow still required the stylesheet contrast
check recorded above. Physical-phone OCR and recovery, screen-reader speech
and native file-picker navigation remain unverified.

## Physical-phone verification

**Complete on the public site, as reported by the owner on December 11.**
The observations below are from the earlier USB-forwarded local preview.
The owner subsequently tested TalkBack and the other features on the published
site and asked to close mobile verification. The owner did not supply per-flow
timings or a speech transcript for that pass. [Review and release scope](../review.md)

The tester reported connecting an Android phone by USB, selecting File
transfer / Android Auto, and seeing a charging indication with USB debugging
enabled. Chrome is the intended handset browser. The computer served the
MendMap preview on loopback port 4173. The tester saw the physical handset
listed as M2103K19PI under Remote Target in desktop Edge, alongside a separate
Android emulator. The tester confirmed saving the USB port forwarding rule
for port 4173. On the first attempt to open `http://localhost:4173/`,
the tester reported a connection-refused error in Android Chrome. The tester
then confirmed that MendMap opened on the physical phone using
`http://127.0.0.1:4173/`. The tester also reported that Chrome confirmed the
download of `phone-receipt.png` on the handset. The tester turned on TalkBack
and reported that its welcome tutorial opened. After closing the tutorial,
the tester returned to TalkBack settings and confirmed TalkBack was still on.
On returning to Chrome, the tester heard TalkBack announce MendMap and then
speak “Household items” as focus moved there.
**The native picker opened and the tester selected the receipt. The import failed before OCR review.** Swipe navigation failed to reach the upload controls on the first attempt. Direct touch reached a file button.

| Check | What to capture on the handset | Observation |
| --- | --- | --- |
| Native picker | With VoiceOver or TalkBack on, activate Upload receipt, locate the fictional file, cancel once, then reopen and select it. Record the picker choices and focus on return. | The tester could scroll to the controls visually with TalkBack off. With TalkBack on, swipe navigation reached the upload section heading and returned to the top. On the direct-touch attempt under Upload receipt, the tester heard “No file chosen, upload file button, double tap to activate.” The reported announcement did not distinguish receipt from warranty. Double-tapping opened the Android picker, where the tester heard “camera” and “photos and videos.” |
| OCR and draft recovery | Time file selection to review. Compare seller and model with the fixture. Cancel review, check the draft, repeat and apply only the seller. Try canceling during reading if there is time. | Failed to reach review after selection. TalkBack read “Failed to fetch dynamically imported module,” spoke a local JavaScript URL and ended with “alert.” OCR accuracy, time to review and draft retention were not observed. |
| Screen-reader announcements | Record what was spoken on entry to reading and review, after applying a suggestion, and after an import error. Note silence, duplicates, delays, and where swipe navigation resumes. | In progress. The tester heard the app name followed by “Household items” on return to the dashboard. After double-tapping Add item, the tester heard “Add item, Heading 1.” |

On December 11, the tester reported hearing “Item name, required, edit box.”
They entered `Sample washer` and left the Add item form open.
At the model field, the tester heard “Model number, edit box.” They entered
`009-KEEP` and left the draft open before selecting a receipt.

After using Back from the picker, the tester reported “Button up no file chosen Chrome add item minimap no file chosen upload receipt no file chosen button in upload documents double tap to activate”. On return, TalkBack identified the receipt control by name and announced its empty state.

On reopening the picker, the tester heard “Choose an action” and “Camera, in
list, four items.” After activating “Photos and videos,” the tester heard
“Recent show roots button out of list. Double tap to activate”. The tester
found `phone-receipt` directly in Recent and reported no Downloads option in
that view. The tester selected the receipt and heard the module-load error
recorded above. The current reader URL on the computer returned HTTP 200 and
`text/javascript`. Phone connectivity to that asset at the time of failure
and the exact cause have not been established.

Use Add item with a fictional name and draft model `009-KEEP`. The
[fictional receipt image](../../tests/browser/fixtures/fictional-phone-receipt.png)
prints seller `Fictional Market` and model `007-W`. Applying only the seller
should keep `009-KEEP`. The [locked fictional PDF](../../tests/browser/fixtures/locked-fictional.pdf)
provides a repeatable error case. Record device model, OS, browser,
screen reader, tested build, and who observed the run alongside the results.
