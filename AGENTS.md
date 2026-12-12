# Working on MendMap

## Product priorities

Help a household member prepare a repair request from an incomplete record.
Keep the first release small enough to ship within the challenge month. Read
the [MVP plan](docs/plan.md) for scope, the [architecture](docs/architecture.md)
for implementation boundaries and the [README](README.md) for current behavior.

- Keep manual entry first on Add and Edit. A name alone is enough. Every
  field must remain editable without a document. Preserve leading zeroes in
  model and part numbers and show saved contacts before purchase facts.
- Keep component scopes and terms together. Only the whole-item end date
  determines status. Include that local calendar day, show “Unknown” without
  a date and leave coverage decisions to the provider.
- Keep repairs linked to their item. Distinguish event date from service date
  and actual cost from the calculator's temporary inputs. Explain both inputs
  and the signed replacement price − repair quote estimate. Never promise
  savings or coverage.

## Code conventions

- Use React, TypeScript, Vite and plain CSS. Follow the surrounding style
  (single quotes, no statement semicolons, two-space indentation). Prefer
  small, focused diffs and meaningful commits. Avoid unrelated formatting.
- Keep hash navigation and household selection in `src/App.tsx`, shared
  navigation in `Shell.tsx` and `Link.tsx`, and drafts in their owning forms.
  A delayed save must respect the current household and screen visit.
- Keep date, item, repair and money rules in `items.ts`, `repairs.ts` and
  `money.ts`. Use integer minor units and one currency per comparison.
- Use `src/repository.ts` for household persistence. Preserve locked
  read–validate–write operations, stale edit checks and demo isolation.
  For schema changes, update `collection.ts`, migration, backup validation,
  fixtures and round-trip tests together. Keep existing households readable.
- Update user-facing behavior in the README, design decisions in the
  architecture notes and verified results in the
  [evidence pack](docs/evidence-pack/README.md). Preserve dated failures and
  distinguish reproduced results from owner reports and untested plans.
  Never invent tests, research, feedback or deployment results.

## Commands and checks

Run from the repository root. Use the lockfile and the
[verified setup and browser prerequisites](README.md#local-setup).

| Command | Purpose |
| --- | --- |
| `npm ci` | Install locked dependencies in a fresh checkout. |
| `npm run dev` | Start Vite for development. |
| `npm test` | Run Vitest, including React Testing Library workflows. |
| `npm run lint` | Run Oxlint. |
| `npm run build` | Run TypeScript project checks and build `dist/`. |
| `npm run test:browser` | Test the **last build** with Playwright. Stop other previews first and free port 4317. |
| `npm run preview` | Inspect the production build locally. |
| `git diff --check` | Check unstaged changes for whitespace errors. |

- Add regression tests with fixes and cover new behavior. Keep rule and UI
  tests in `src/*.test.ts` or `src/*.test.tsx` and browser cases in
  `tests/browser/*.e2e.ts`.
  Test success, invalid or missing inputs and recovery. Use isolated fictional
  data. Never clear a user's actual storage during a test.
- For code changes run tests, lint and build. Rebuild before browser tests
  for UI, navigation, storage, import or bundling changes. Exercise both
  default and touch-enabled WebKit runs for cross-browser changes using the
  [test instructions](README.md#tests-and-checks). Check native locks, reload
  and sibling tabs in a browser. The unit suite uses a lock shim.
- For documentation, verify commands, relative links, screenshots and UI
  labels against the checkout. Report failures, skipped checks and device
  limitations explicitly. Keep generated builds and test output out of Git.

## Accessibility

Use semantic regions, ordered headings, visible labels and native controls.
Keep the skip link, visible focus and keyboard access to all actions. Focus
the new heading on navigation, describe and focus invalid fields, announce
outcomes and return focus to the trigger after dialogs and repair edits.
Give repeated fields unique row labels. Keep status understandable without
color. Check normal text contrast of at least 4.5 to 1, reduced motion and
reflow at 320 CSS pixels without horizontal scrolling. Check keyboard paths
and review axe findings. Report physical device and screen-reader checks
separately from emulation.

## Privacy and release boundaries

- Store household data only in this browser. Keep demo state in memory.
  Allow user-initiated readable JSON export and validated, explicitly
  confirmed replacement. Preserve existing data on failed saves and restores.
- Keep file assistance optional and on-device. Bundle reader assets locally.
  Only selected, editable fields may reach a saved item. Never persist, log,
  transmit or export source files, raw text or review excerpts. Keep record
  values out of telemetry, browser titles and diagnostic messages.
- Use fictional data only for demos, fixtures, screenshots and examples.
  Never commit secrets, credentials, real backups or personal, employer,
  customer or medical data.
- Accounts, a backend, analytics, remote processing and external integrations
  require a separately approved plan. Follow the
  [approved plan](docs/plan.md#approved-implementation-plan) for implementation
  scope. Pushing, publishing and enabling remote automation each need separate
  authorization.
