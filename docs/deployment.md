# MendMap deployment checklist

**December 13, 2026 · Release status.** [Sites version 7](evidence-pack/README.md#sites-version-7)
is public. It adds restore comparison and keeps the household format 3 used by
[version 6](evidence-pack/README.md#sites-version-6). Version 6 remains
available as a rollback candidate. No rollback was performed.

**Earlier releases.** Sites version 3 was published on
December 12. Saved version 4 has the same archive hash and no recorded
deployment. Both predate the [review fixes](project-review.md#findings-and-fixes),
[item save cancellation](evidence-pack/README.md#item-save-cancellation),
[saved service visits](evidence-pack/README.md#saved-service-visits),
[serial numbers](evidence-pack/README.md#serial-numbers),
[collection search](evidence-pack/README.md#collection-search),
[repair request drafts](evidence-pack/README.md#repair-request-drafts),
[unsaved changes](evidence-pack/README.md#unsaved-changes),
[form limits](evidence-pack/README.md#form-limits),
[storage recovery guidance](evidence-pack/README.md#storage-recovery) and
[automatic file backup](evidence-pack/README.md#automatic-file-backup).
The [release recheck](evidence-pack/README.md#release-recheck) identifies
the public and candidate bundles separately. MendMap uses the
[public GitHub repository](https://github.com/RamanandPatil/mendmap) for source
and [ChatGPT Sites](https://mendmap.boxypaper32.chatgpt.site) for hosting.
Keeping the same HTTPS origin preserves access to browser-local households.
The [Ship evidence](evidence-pack/README.md#ship) records verification and
the outstanding physical-device check.

## Next release

Start a fresh checklist for each candidate. The checked boxes later in this
file belong to version 3.

- [ ] Identify the exact reviewed GitHub commit containing the fixes. Check
  the diff, exclusions and Git metadata, then obtain separate push approval.
  Confirm the successful main run corresponds to that commit.
- [ ] Rebuild from the lockfile. Repeat the [local checks](../README.md#tests-and-checks)
  including both browser engines. Match the full output against the reviewed
  candidate. The [December 13 hashes](evidence-pack/test-matrix.md#december-13-recheck)
  apply only to that build.
- [ ] Check the native file picker, TalkBack, cancellation and manual recovery
  on a physical phone. Record version and runtime. Use fictional data.
- [ ] Verify a rollback build that understands household format 6. Sites
  versions 6 and 7 cannot read upgraded records. Try backups from versions
  2 through 5, add a serial, a repair status and a maintenance schedule, then
  mark a task done. Reload and restore the new version 6 backup in a fresh
  profile. Check linked repairs, statuses, schedules, completion notes and leading zeroes.
- [ ] Follow the [Sites procedure](#publish-to-chatgpt-sites) with separate
  authorization for synchronization and deployment. Keep the prior verified
  release available. Confirm rollback can read the current household format.
- [ ] Repeat the [live checks](#verify-after-publication) against the new
  version. Verify the entry and reader hashes, cancellation of Add, Edit,
  repair and restore under a held lock, second drafts, mixed receipt labels
  and exported JSON in a fresh profile. Reschedule one of two fictional
  visits and check their order after reload outside the demo. Search for
  a serial number and verify that the date panels remain unchanged.
  Prepare a fictional repair request. In an isolated test environment,
  verify the pasted text matches the edited message and excludes unselected
  fields. Check the manual copy fallback when clipboard access is denied.
  Use Back on a changed item and choose **Keep editing**. Check that
  discarding a repair edit leaves the saved timeline unchanged.
  Paste an overlong note, verify the warning, shorten it and save.
  Check that the corrected text and other edits survive reload.
  In isolated test profiles, check the blocked storage and unreadable
  record screens. Restore a fictional backup in an empty second profile
  and verify that the original data stays unchanged.
  Use a disposable JSON download to check the native file picker on desktop.
  Connect it, save a repair, reopen the browser, renew access if asked and
  inspect the saved JSON. Test a conflict from another editor, disconnect,
  then restore in an empty profile. Check the manual fallback on mobile.
  Record UTC time, both source commits, version, results
  and gaps. Stop rollout if a record changes after a queued cancellation
  or a disallowed label reaches the backup.

## Publish to ChatGPT Sites

The current [GitHub workflow](../.github/workflows/ci.yml) prepares release
instructions. Publishing requires an authorized Sites session.

1. Open the successful `main` push under **Actions → CI**. Copy the full
   commit SHA from the run summary. Review that revision and run both
   [Playwright suites](../README.md#tests-and-checks) against a fresh build.
2. In Codex with Sites access, use the request below after approving the
   Sites source push. Replace `<SHA>` with the tested GitHub commit.

   > Use @Sites to prepare a release of the existing MendMap site at
   > https://mendmap.boxypaper32.chatgpt.site from RamanandPatil/mendmap
   > commit `<SHA>`. Preserve the public audience and hosting manifest.
   > Compare the tracked files with the Sites checkout and flag unexpected
   > differences. Build with `npm ci` and `npm run build`. Sync the approved
   > source, package the static `dist/` output and save a version for review.
   > Stop before deploying. Report the Sites source SHA and saved version.

3. Compare the packaged assets with the tested build. Investigate differences
   before continuing. Keep the previous live version available for rollback.
   Keep the Sites manifest in the separate Sites checkout and short-lived
   credentials out of GitHub.
4. Once publication is approved, ask @Sites to deploy that exact saved
   version to the existing public URL. Confirm a successful deployment,
   repeat the [live checks](#verify-after-publication) with fictional data
   and record both commit IDs, version, URL and results in the evidence pack.

## Review before publication

**Version 3 record · December 12.** The source references, filenames and
approval checks through the end of this page describe that release.

- [x] Compare with [main at d5683b9](https://github.com/RamanandPatil/mendmap/commit/d5683b94dc3b9bfc8dc65eb7d483783debea338e).
  Its tree matches local `4f8d974`. Recheck the base if main advances.
  Review the following files together, including the pending Document work.

| Proposed change on GitHub | Files |
| --- | --- |
| Update public instructions and release exclusions | `README.md`, `AGENTS.md`, `.gitignore` |
| Update design and evidence | `docs/architecture.md`, `docs/evidence-pack/README.md`, `docs/evidence-pack/test-matrix.md` |
| Add this checklist | `docs/deployment.md` |
| Add fictional screenshots under `docs/screenshots/` | `comparison.png`, `dashboard.png`, `document-review.png`, `repair-summary.png`, `repair-timeline.png` |

- [x] Review author and committer addresses before committing. Use a verified
  GitHub no-reply address for future commits if keeping email private.
  Existing commit metadata remains public. Review the anonymized interview
  and owner-reported device notes separately from the fictional demo.
- [x] Check the proposed file list and diff, including binary previews. Exclude
  credentials, local configuration, backups, personal documents, browser
  profiles, logs, test output, dependencies and generated builds. Keep the
  existing `.openai/hosting.json` in the Sites source checkout only.
  Ignore rules do not remove tracked files or prevent Vite from copying
  everything under `public/`. Inspect the final output separately.
- [x] Obtain approval for a GitHub push before sending changes. No visibility
  change, history rewrite, GitHub Pages, Actions workflow, dependency or
  application code change is proposed.

## Build and deploy

- [x] From a fresh checkout follow [setup](../README.md#local-setup) and
  [checks](../README.md#tests-and-checks). Run `npm ci`, `npm test`,
  `npm run lint`, `npm run build`, then `npm run test:browser` in the default
  browser and touch WebKit. Keep port 4317 free. Run `git diff --check`.
- [x] Review the complete output against the tested file hashes. Serve only
  the contents of `dist/` at `/` over HTTPS. Include `index.html`, `favicon.svg`,
  `icons.svg`, `assets/`, `document-assets/pdf/` and `document-assets/ocr/`.
  Serve JS and MJS as JavaScript and WASM as `application/wasm`. Preserve
  the compressed English data file. Hash routes need no rewrites.
- [x] Recheck the current Sites version and keep version 2 available for
  rollback. Preserve the project, public audience and static directory
  `dist`. Review the Sites source diff before any source push. Use the
  tested build inputs and existing Sites manifest. No environment secrets,
  server, database, DNS or access-policy changes are needed.
- [x] With separate authorization for Sites source synchronization and
  publication, package and save the matching version, then deploy it.
  Check the terminal deployment status. The entry script should change
  from `index-Dk8CEBm1.js` to `index-DsFy-5xn.js`. The CSS stays
  `index-BVqDyS5Y.css`. Investigate any build mismatch before release.

## Verify after publication

- [x] Signed out, open GitHub and verify the default branch, exact published
  commit, README, screenshots, evidence links and exclusions. Record a
  permanent commit link and any actual release tag.
- [x] Open the live URL in a fresh profile. Confirm HTTP 200, account for
  host HTML changes, check bundle hashes, reader assets and request failures.
  Check that the deployment corresponds to the approved source.
- [x] Use **Explore fictional demo**, open **Laundry washer**, check model
  `007-FW`, separate warranty terms and the generic item tab title. Exit demo.
  Save a fictional name-only item, reload, edit it, verify a sibling tab
  and confirm the demo remains isolated. Never clear an existing profile.
- [x] Try a fictional text PDF and the [receipt PNG](../tests/browser/fixtures/fictional-phone-receipt.png).
  Verify same-origin reader requests, apply only the seller, export JSON
  and cancel a restore after checking counts. Check keyboard navigation
  and 320 px reflow.
- [ ] Repeat the [physical phone recovery case](review.md#remaining-risks)
  with TalkBack on version 3.
- [x] Append URLs, UTC time, GitHub SHA, Sites source SHA and version, bundle
  identity, observations, failures and untested devices to the
  [evidence pack](evidence-pack/README.md#ship). Update the README version
  note only after the new deployment is verified.

If a release breaks saving, isolation or document processing, pause rollout.
With owner authorization, redeploy a verified, data-compatible version at the
same origin, check its entry script and repeat the smoke tests. Record the
failure and rollback. A deployment rollback cannot restore browser data.
Keep household backups private and avoid clearing site storage.
