# Browser-only candidate, 30–31 December 2026

This is local evidence for the working tree, not a deployed version.
See the [open publication checks](../deployment.md). No hosted
configuration was changed.

## Build and scope

Root type checks, build, lint and 259 unit tests passed. A separate
source copy built after npm ci reproduced all 218 files by relative
path and SHA-256 (20,257,911 bytes). The initial offline cache lacked
zlibjs. The registry-backed install succeeded with the optional
Tesseract funding postinstall blocked. npm audit --omit=dev reported
zero known vulnerabilities at the time of the check.

Only index.html, assets and document-assets are in the release ZIP.
The generated application assets had no matching API paths, Firebase
app hosts, Worker hosts, test drill names or admin key markers.
Localhost references were a browser lock error message and bundled
Tesseract package metadata. The [public entry test](../../tests/browser/public.e2e.ts)
checks local requests through opening backup and reloading it.

| Local artifact | SHA-256 |
| --- | --- |
| Candidate ZIP | `7B246BBD597B0C561B06A221E7F186E07D60D6391829F94F51548A5EFE8A0E29` |
| Candidate index.html | `4A67CCA874110B98DA8602F38C14A05E04B76E2E47F76A74E2A966BC1762AB7E` |
| Fallback ZIP from 5219558 | `5535CAC91C73F8DB9999C9BEB40D27A916560EF9AD5FACE8C046391893377879` |

All ZIP entries were hashed against their source files. Compare extracted
files for repeat builds because ZIP timestamps can change.

## Recovery rehearsal

An isolated Playwright check served the candidate, fallback and candidate
again at the same intercepted HTTPS origin in Chromium and WebKit.
After importing the [format-6 fixture](../../tests/browser/historicalBackup.ts),
each switch reloaded the app and exported JSON equal to the input including
leading zeroes, linked repair, maintenance schedule and completion history.
The new storage disclosure distinguished builds. Both runs passed.
This tests local compatibility. The fallback has not been staged on Sites.

## Browser checks

The sandboxed Edge launch failed before test execution. A second preview
also encountered the Vite project lock. The successful local reruns used
separate loopback ports and output folders outside browser sandbox
restrictions, with one Playwright worker, no retries and the same build.

| Engine | Passed | Skipped | Failed |
| --- | ---: | ---: | ---: |
| Edge | 95 | 0 | 0 |
| Chromium headless shell | 95 | 0 | 0 |
| Touch WebKit | 86 | 9 | 0 |

The nine WebKit skips cover Chromium-only direct file updates. Manual
backup and format 2 through 6 compatibility passed. Coverage included
native locks, sibling tabs, reload, keyboard paths, local OCR and PDF
processing, reduced motion and 320 CSS pixel reflow. Axe assertions passed
with one incomplete contrast check per engine for the decorative Add
arrow. Its inherited #235342 on #fffef9 calculates to 8.71 to 1.
Physical phone, native picker and screen-reader checks remain open.

The isolated GitHub release source excludes sandbox experiments. Its clean
build reproduced the same 218 files. Lint and all 225 included unit tests
passed. The 259 count above includes workspace-only tests.
