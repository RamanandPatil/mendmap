# MendMap deployment checklist

**December 12, 2026 · Awaiting owner review.** Use the existing
[public GitHub repository](https://github.com/RamanandPatil/mendmap) for source
and [ChatGPT Sites](https://mendmap.boxypaper32.chatgpt.site) for hosting.
Keeping the same HTTPS origin preserves access to browser-local households.
The [Ship evidence](evidence-pack/README.md#ship) distinguishes the current
public version from this candidate.

## Review before publication

- [ ] Compare with [main at d5683b9](https://github.com/RamanandPatil/mendmap/commit/d5683b94dc3b9bfc8dc65eb7d483783debea338e).
  Its tree matches local `4f8d974`. Recheck the base if main advances.
  Review the following files together, including the pending Document work.

| Proposed change on GitHub | Files |
| --- | --- |
| Update public instructions and release exclusions | `README.md`, `AGENTS.md`, `.gitignore` |
| Update design and evidence | `docs/architecture.md`, `docs/evidence-pack/README.md`, `docs/evidence-pack/test-matrix.md` |
| Add this checklist | `docs/deployment.md` |
| Add fictional screenshots under `docs/screenshots/` | `comparison.png`, `dashboard.png`, `document-review.png`, `repair-summary.png`, `repair-timeline.png` |

- [ ] Review author and committer addresses before committing. Use a verified
  GitHub no-reply address for future commits if keeping email private.
  Existing commit metadata remains public. Review the anonymized interview
  and owner-reported device notes separately from the fictional demo.
- [ ] Check the proposed file list and diff, including binary previews. Exclude
  credentials, local configuration, backups, personal documents, browser
  profiles, logs, test output, dependencies and generated builds. Keep the
  existing `.openai/hosting.json` in the Sites source checkout only.
  Ignore rules do not remove tracked files or prevent Vite from copying
  everything under `public/`. Inspect the final output separately.
- [ ] Obtain approval for a GitHub push before sending changes. No visibility
  change, history rewrite, GitHub Pages, Actions workflow, dependency or
  application code change is proposed.

## Build and deploy

- [ ] From a fresh checkout follow [setup](../README.md#local-setup) and
  [checks](../README.md#tests-and-checks). Run `npm ci`, `npm test`,
  `npm run lint`, `npm run build`, then `npm run test:browser` in the default
  browser and touch WebKit. Keep port 4317 free. Run `git diff --check`.
- [ ] Review the complete output against the tested file hashes. Serve only
  the contents of `dist/` at `/` over HTTPS. Include `index.html`, `favicon.svg`,
  `icons.svg`, `assets/`, `document-assets/pdf/` and `document-assets/ocr/`.
  Serve JS and MJS as JavaScript and WASM as `application/wasm`. Preserve
  the compressed English data file. Hash routes need no rewrites.
- [ ] Recheck the current Sites version and keep version 2 available for
  rollback. Preserve the project, public audience and static directory
  `dist`. Review the Sites source diff before any source push. Use the
  tested build inputs and existing Sites manifest. No environment secrets,
  server, database, DNS or access-policy changes are needed.
- [ ] With separate authorization for Sites source synchronization and
  publication, package and save the matching version, then deploy it.
  Check the terminal deployment status. The entry script should change
  from `index-Dk8CEBm1.js` to `index-DsFy-5xn.js`. The CSS stays
  `index-BVqDyS5Y.css`. Investigate any build mismatch before release.

## Verify after publication

- [ ] Signed out, open GitHub and verify the default branch, exact published
  commit, README, screenshots, evidence links and exclusions. Record a
  permanent commit link and any actual release tag.
- [ ] Open the live URL in a fresh profile. Confirm HTTP 200, the expected
  HTML and bundle hashes, working reader assets and no failed requests.
  Check that the deployment corresponds to the approved source.
- [ ] Use **Explore fictional demo**, open **Laundry washer**, check model
  `007-FW`, separate warranty terms and the generic item tab title. Exit demo.
  Save a fictional name-only item, reload, edit it, verify a sibling tab
  and confirm the demo remains isolated. Never clear an existing profile.
- [ ] Try a fictional text PDF and the [receipt PNG](../tests/browser/fixtures/fictional-phone-receipt.png).
  Verify same-origin reader requests, apply only the seller, export JSON
  and cancel a restore after checking counts. Check keyboard navigation,
  320 px reflow and the [physical phone recovery case](review.md#remaining-risks).
- [ ] Append URLs, UTC time, GitHub SHA, Sites source SHA and version, bundle
  identity, observations, failures and untested devices to the
  [evidence pack](evidence-pack/README.md#ship). Update the README version
  note only after the new deployment is verified.

If a release breaks saving, isolation or document processing, pause rollout.
With owner authorization, redeploy the last verified Sites version at the
same origin, check its entry script and repeat the smoke tests. Record the
failure and rollback. A deployment rollback cannot restore browser data.
Keep household backups private and avoid clearing site storage.
