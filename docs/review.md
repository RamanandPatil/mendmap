# MendMap review · December 11, 2026

**Historical review.** For the December 13 assessment, see the
[eight-stage review](project-review.md) and [new regression results](evidence-pack/test-matrix.md#december-13-recheck).
PR #1 subsequently merged and the [version 3 release](evidence-pack/README.md#ship)
included the fixes below. The December 13 changes are local.

Reviewed the changes from `0da4476` on `main` through the submitted feature
snapshot `41bc4ce`, including the new importer, fictional demo, form and
navigation changes, dependencies, fixtures and tests. Review fixes are
separate from the feature snapshot in [draft PR #1](https://github.com/RamanandPatil/mendmap/pull/1).

## Findings by severity

| Severity | Finding and impact | Disposition |
| --- | --- | --- |
| High | A household save queued behind a Web Lock could finish after the user entered the fictional demo. Its callback loaded the real household and navigated to the saved item under the demo banner. | **Fixed.** Save, archive, repair and restore completions refresh only their originating household. A browser test holds a real lock, enters the demo and releases it. The demo keeps its fictional items and exiting it shows the completed household save. |
| Medium | Leaving Add item and starting a second draft at the same URL let the first save redirect away and discard the second draft. | **Fixed.** Navigation after a write also checks the originating visit. A separate regression test verifies the second draft survives when the lock is released. |
| Medium | A missing document-reader module put the browser's internal asset URL in a spoken alert. The earlier local-phone test recorded this symptom. | **Fixed.** The form displays only messages written for users. A blocked-module test checks recovery instructions, focus on the file input, the original draft value and empty storage. The cause of the earlier handset's asset-load failure is unknown. |
| Medium | A stalled module download could hold the reading dialog open past the advertised 45 seconds. The old timeout waited for the outstanding operation to settle before updating the UI. | **Fixed.** The deadline closes the dialog, aborts processing and restores focus. Canceled and late results are ignored. The browser test holds the module response while advancing the clock. |
| Low | Item details copied the household's item name into the browser tab title, exposing it outside the item view. | **Fixed.** The tab uses “Item details · MendMap.” The page heading still identifies the item for screen-reader and visual navigation. The demo-isolation test asserts both. |
| Low | The previously intermittent Edge backup test again timed out waiting for a file chooser. | **Fixed in the test.** Wait for route focus, register the chooser listener before tabbing, then activate the native control with Space. Five consecutive Edge runs passed, exercising both Cancel and Replace household each time. |

## Earlier issues

| Previously recorded issue | Current disposition |
| --- | --- |
| Item and repair validation left focus away from the invalid input. | **Fixed.** Both forms focus the field and associate the error text with it. |
| Add and Edit lacked receipt and warranty import. The first import build also had incorrect asset paths and mislabeled file errors as timeouts. | **Fixed.** Both routes expose the controls. The production tests exercise bundled PDF, JPEG and PNG processing, cancellation and distinct file-error messages. |
| WebKit skipped navigation links and backup Cancel, and repair save lost its focus target. | **Fixed.** Keyboard walkthroughs reach the links and return focus to the triggering timeline button. |
| A sibling tab could retain an old item after storage was cleared. | **Fixed.** The app subscribes to storage events and reconciles the initial read. The open sibling and a reloaded tab both show the deletion. |
| Axe could not calculate contrast for the decorative arrow on the empty dashboard. | **Closed by inspection.** The arrow is hidden from assistive technology. Its inherited foreground and surface give a recorded contrast ratio of 8.71 to 1. Axe still reports the calculation as incomplete. |
| The earlier USB-forwarded Android preview had picker navigation difficulty and failed before OCR review. | **Public-site mobile and TalkBack verification complete, owner-reported.** The local-preview observations remain in the historical record. [Test matrix](evidence-pack/test-matrix.md#physical-phone-verification) |

## Data handling and complexity

Traced selected files through the local PDF/OCR workers, review dialog, editable
form, storage and JSON export. Browser tests observed same-origin GET requests
without bodies during the exercised imports. They also checked that an
unselected brand and fictional billing/payment markers were absent from the
saved collection and downloaded backup. Backup restore validates the incoming
collection and rechecks the preview under the write lock. The fixes reuse
the existing storage and form paths. [Import checks](../tests/browser/document-import.e2e.ts) · [Backup checks](../src/backup.test.tsx)

## Checks on the fix commit

| Check on `9ee4c61` | Result |
| --- | --- |
| `npm test` | 57 of 57 passed across seven files. |
| `npm run lint` and `npm run build` | Oxlint, TypeScript and the Vite production build passed. |
| `npm run test:browser` | Edge passed all 25 cases in 31.1 seconds with zero retries. |
| Same suite with `MENDMAP_BROWSER=webkit` | Touch-enabled WebKit passed all 25 cases in 36.4 seconds with zero retries. |
| `git diff --check main` | Passed. Git now treats the encrypted PDF fixture as binary, preserving its cross-reference bytes on checkout. |

The first three new browser cases failed against the earlier production
bundle. A fourth caught the lost draft when reopening Add item during a
queued save. All four passed on the final build. The first full Edge run
also reproduced the historical backup chooser timeout before its test fix.
Both final browser runs used fictional households at 320 CSS pixels.

## Owner response and GitHub review

The owner reported testing TalkBack and the other features on mobile using
the published ChatGPT Site. They asked to mark that pass complete, retain
earlier issues with their current status, commit the fixes and open a PR.
This is the owner's report for the public release. The new PR fixes were
checked against a local production build. [Published site](https://mendmap.boxypaper32.chatgpt.site)

Codex performed the local code review and requested a separate GitHub Codex
review on the feature snapshot. GitHub accepted the request. The PR had no
bot reaction, review or findings at the last check. The repository's Codex
review configuration could not be verified with the available account access.
[GitHub review request](https://github.com/RamanandPatil/mendmap/pull/1#issuecomment-7621255470)

## Remaining risks

OCR quality depends on image legibility and recognized labels. Users can
correct each suggestion, leave it unchecked or continue manually. Test
fixtures cover common supported inputs. Reading limits and a deadline do
not establish peak memory use on every handset.

The owner completed a public-site mobile pass on the build preceding this
PR. The targeted handset check remains open for the newer recovery message.
With TalkBack on, open Add item online in a fresh private tab, enter
a fictional model, then go offline before selecting the first receipt. Check
that the alert offers manual entry, focus returns to Upload receipt, and the
typed model is still present. Reconnect after the check.
