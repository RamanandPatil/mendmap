# MendMap backend implementation roadmap

**December 19, 2026 · Proposed work · No milestone has passed.**
The [backend plan](backend-plan.md) sets the scope and safeguards. The
[architecture guide](backend-architecture.md) shows the proposed behavior.
The [approved MVP](plan.md#approved-implementation-plan) still stores
records in the browser. This roadmap grants no permission to implement,
provision services, move data, spend, push, publish or enable automation.

**Start with M0.** The baseline is browser commit `46ff175`. The release
proposal now includes format 6, dashboard repair actions, recurring
schedules and [history corrections](#maintenance-acceptance-cases).
Keep the browser path operational throughout. The first decision is
whether to approve a fictional-data feasibility exercise. No transfer of
a real household is part of that exercise.

**Local evidence, December 19.** On the browser baseline, all 222 Vitest
tests passed. The format 6 demo round-tripped locally. See the
[size measurement](backend-plan.md#storage-estimates). Mermaid 11.12.2
rendered the eleven architecture diagrams and the milestone map as SVG
in isolated Edge. These checks do not establish cloud feasibility, provider
availability, offline guide delivery or release readiness.

**First-release scope confirmed December 14.** [Individual repair recovery](backend-plan.md#recover-one-missing-repair)
is required alongside missing-item recovery and full replacement. M2A
defines its contract, M2C proves the write is atomic and M3B proves the
owner can complete the workflow. M3C blocks release if any required
[repair recovery case](#individual-repair-acceptance-cases) is unresolved.

**Release scenario.** A washer fails a month after the owner recorded it.
On a different phone they sign in, find the saved number and model, read
the term for the affected part and log the call. The old phone is unavailable.
The visit must still work if the record has only a name. If the service
is down, the offline path requires the private JSON download and a
standalone viewer saved in advance. It must work without the app origin.

## Review gates

The first 12 gates cover December 14. The last five cover December 18.
All remain open until verified. Milestone owners below supply the evidence.

| Finding | Where to verify | Required evidence |
| --- | --- | --- |
| High · Uncertain saves | [M2C](#m2c), M3B | Delayed grant, commit, cancellation and fresh attempt cannot create duplicates |
| High · Shared-device sign-out | [M2B](#m2b), M3A | Offline lock, restart and suspended-tab tests with two identities |
| High · Private deletion status | [M2D](#m2d) | One-job lookup survives lost acknowledgement and identity removal without disclosing records |
| High · Incomplete quota model | [M1](#m1), M3C, every increase | Reconcile separate registry, household and final authorization calls with provider counters. Retain the lower cap at any threshold. |
| Medium · Registry integrity | [M2D](#m2d) | Separate outage and corruption drills with a forbidden rollback case |
| Medium · Firebase failure | [M2B](#m2b), M3C | No private access on failed verification, verified recovery afterward |
| Medium · Origin-independent access | [M3B](#m3b) | Previously downloaded viewer and backup work offline |
| Medium · Lost Google identity | [M3B](#m3b) | New eligible account imports only owner-held data |
| Medium · Privacy approval | [M0](#m0), M4A | Named reviewer, approved regions, rights test and dated notice before real records |
| Medium · Manual deletion coverage | [M2D](#m2d), M4A | Named backup handles a missed shift and overdue job without paid automation |
| Medium · Legacy hosting | [Exit decision](#pilot-and-release-decisions) | Evidence of free continuity for the exact export window or a paused transition |
| Medium · Document handoff | [M0](#m0), M3C | Reproducible version and diagram inventory reviewed separately from code |
| High · Maintenance integrity | M2A, M2C, M3A, M3B, M3C | [Correction and replay cases](#maintenance-acceptance-cases) preserve manual reminders and prevent partial or duplicate work |
| High · Backup compatibility | [M0](#m0), M2A, M3B, M3C | Confirm release schema and demonstrate lossless imports from formats 2 through 6, status and maintenance preservation, format 6 export and fallback |
| High · Activation order | [M2B](#m2b) | Prove setup cannot access a household and only verified activation issues fresh active credentials |
| Medium · Deletion race | [M2C](#m2c), M2D | Force both seal orderings. Separate owner deletion from external identity loss. Prove no late mutation, unapproved purge or resurrection. |
| Medium · Registry capacity | [M1](#m1), M2D, every increase | Show independent registry and account headroom, including cleanup under low limits |
| Medium · Shared Google session | [M1](#m1), M2B, M3A | Test retained provider sign-in, account choice, isolated profiles and canceled sensitive actions |

## Milestone map

The numbers match the [six stages](backend-plan.md#implementation-stages-after-approval).
Each row proposes a role responsible for presenting evidence. Team
assignments remain open. Links lead to the steps and pass conditions.

| Milestone | Must pass first | Accountable role | Result to review |
| --- | --- | --- | --- |
| [0 · Scope](#m0) | None | Product owner | Signed decision record and spending boundary |
| [1 · Feasibility](#m1) | 0 | Technical lead | Measured go or stop decision on a disposable build |
| [2A · Contracts](#m2a) | 1 | Data lead | Format 6 fixtures, recovery compatibility and migration rules |
| [2B · Identity](#m2b) | 2A | Security lead | Restricted setup, promotion, owner isolation and session lifecycle |
| [2C · Persistence](#m2c) | 2A, 2B | Backend lead | Atomic writes, receipts and conflict recovery |
| [2D · Operations](#m2d) | 2B, 2C | Operations owner | Quota controls, deletion and recovery drills |
| [3A · App workflows](#m3a) | 2B, 2C | Frontend lead | Repair call and maintenance corrections across devices with fictional records |
| [3B · Portability](#m3b) | 2C, 3A | Data lead | Migration, verification, item and repair recovery, replacement and local viewer |
| [3C · Release candidate](#m3c) | 2D, 3A, 3B | Release owner | Reviewed build and rollback evidence |
| [4A · Internal](#m4a) | 3C | Release owner | Private rehearsal with 25 fictional owners |
| [4B · Private beta](#m4b) | 4A | Product owner | Up to 250 consenting owners and measured usage |
| [5A · Public beta](#m5a) | 4B | Release owner | Up to 1,000 households |
| [5B · Public release](#m5b) | 5A | Operations owner | Up to 5,000 households |
| [5C · Conditional expansion](#m5c) | 5B | Product owner | Decision on up to 10,000 households |

Operations and app work can proceed independently after 2C. Both must
converge before the release candidate. The order is dependency-based.
Calendar dates depend on approval, physical-device access and pilot results.

```mermaid
flowchart TD
  A["0 · Approve scope"] --> B["1 · Measure full request costs"]
  B --> C["2A · Format 6 contracts"] --> D["2B · Setup and activation"] --> E["2C · Atomic saves and sealing"]
  E --> F["2D · Both deletion paths and quota drills"]
  E --> G["3A · Account, repairs and maintenance"] --> H["3B · Format 6 recovery"]
  F --> I["3C · Release candidate"]
  H --> I
  I --> J["4A · Internal 25"] --> K["4B · Private 250"]
  K --> L["5A · Public 1,000"] --> M["5B · Public 5,000"] --> N["5C · Review 10,000"]
```

The diagram shows the immediate prerequisites. The table also names
earlier milestones whose contracts must still hold.

### How to close a milestone

Record the milestone, date, owner, reviewer, environment, commit or
document revision, acceptance case, expected and observed outcomes, evidence
link, remaining risks and decision. Record skipped cases and failures with
their original dates. A required check without evidence stays open. Attach
only sanitized findings and fictional examples to the
[evidence pack](evidence-pack/README.md). Never attach tokens, account
details, production records or backups.

**Stop rule.** Freeze progress on dependent milestones for any unexpected
charge, isolation failure, private data in logs, silent data loss, false
save confirmation or unresolved recovery failure. Preserve the last safe
state, document the cause, fix it under the approved scope and repeat the
failed test and related regressions. There is no automatic paid fallback.

## M0

### Agree on the release boundary

1. Review Google-only access, one private household per account, the new
   origin, explicit transfer and the absence of offline writes or sharing.
   Compare [today and the proposal](backend-architecture.md#what-changes).
2. Name the release, security, privacy and backup contacts. Identify a
   second reviewer for emergency data recovery. Agree on launch regions,
   retention, deletion handling and the loss possible since the last export.
   Record who can authorize disposition of orphaned records and how to
   preserve them if that authority or the evidence is missing.
3. Review free-only billing controls, permitted downtime, the legacy Site
   exit decision and whether an independent operator backup is required.
   Verify that the originally planned free services remain available.
4. Review the shared-device trade-off of interactive sign-in on reload,
   the five-minute reservation window and the seven-day deletion code.
   Confirm the [format 6 target](backend-plan.md#format-6-compatibility)
   against the release candidate. Record the source build and supported
   readers. Require preservation of version 5 schedules and version 6
   history even without a live task. Confirm that cloud exports remain
   manual and local connected files and snapshots stay on the old origin.
   Require owner-controlled sign-in contexts. Document why an existing
   Google session can bypass a password prompt and exclude shared signed-in
   profiles unless independent verification becomes feasible at $0.
   Record approval of the changed storage boundary and isolated feasibility
   work. List outstanding provider access and deployment authorizations.
5. Prepare the documentation handoff. Inventory the plan, roadmap and
   architecture Markdown together. Treat the eleven architecture diagrams
   and one dependency map as sources for the separate offline HTML guide.
   Record revision or file hashes, renderer version, order and guide hash.
   Verify relative links, labels and local rendering. Review sanitized
   documentation alone before any authorized version-control inclusion.
   Keep unrelated changes out. Archive or regenerate the guide from the
   same revision. Repeat at M3C. A local copy alone is insufficient for
   shared sign-off. This step grants no permission to commit or publish.

**Accept when** the decision record covers every [open decision](#decision-register),
names who can stop rollout and records the scope of approval. A paid
requirement, unresolved privacy obligation or lack of authorization blocks
the affected work. Keep the existing household workflow unchanged.

## M1

### Prove the highest-risk assumptions first

1. With authorization, isolate disposable Firebase and Cloudflare resources
   from production. Check free account types, absence of billing links,
   test identities, available quotas and removal of preview access.
2. Prove [sign-in and activation](backend-architecture.md#sign-in-and-activation)
   first. Measure cold and warm cookie issuance, verification, revocation
   and concurrent requests. Separate network latency from gateway CPU.
   Demonstrate restricted setup before activation, then reauthentication
   when Google already has a session. Test one and multiple remembered
   accounts, cancellation and a clean private window on shared hardware.
3. Use a minimal test page and private store to round-trip a full collection,
   recover an item with repairs and a separate missing repair, rehearse
   hosted restore and interrupt sign-in with
   a draft open. Test mobile popup failure and restricted browser storage.
4. Complete the [request cost worksheet](backend-plan.md#measure-the-entire-request-path)
   with synthetic journeys, including rejected traffic, session checks,
   reservation, commit, status and cleanup. Model absent features with
   equivalent operations and repeat against the finished candidate at M3C.
   Trace one protected dashboard read, then one successful reservation,
   submit and read-back. The [illustrative model](backend-plan.md#daily-activity-estimates)
   expects three object requests for the read and nine for the complete
   save with read-back. Count initial and final registry checks separately.
   Explain any difference using actual request boundaries. Include both
   deletion paths, failed lookups, retries, background work and other
   account usage. Simulate low limits without exhausting live quotas.
   Document the teardown or isolation of disposable resources.
5. Measure [registry and household bytes](backend-plan.md#registry-storage-budget)
   independently. Include fixed pages, session churn, abandoned activations,
   quota reservations, indexes, retained jobs and expiry backlog. Use the
   lower Free per-object limit until verified. Measure sparse and full
   format 6 households, with and without repair status, many tasks and
   long histories. Measure completion and correction paths separately. Simulate a full registry with spare account space.

**Accept when** every [feasibility check](backend-plan.md#first-feasibility-check)
has reproducible evidence. Record sample counts, median, 95th percentile
and maximum CPU. Require measured headroom below 10 ms per gateway request,
no resource errors, a successful 2 MiB round trip, rejection at one byte
over and no cross-account access. Show raw aggregate deltas, baseline,
peak mix and limiting quota. Replace estimates with measured per-journey
counts and a derived cap. Rehearse 250 daily owners as the initial load
target using fictional requests. Treat 1,000 as a stress scenario.
At 20 calls each and three object requests per call, 1,000 owners reach
the 60,000 threshold before overhead. Prove the proposed pilot fits
strictly below 60% of each allowance, including overhead. Demonstrate
a safe stop at $0. A failed check returns to M0 for a free redesign.

## M2A

### Freeze the data and operation contracts

1. Inventory all current [repository operations](../src/repository.ts)
   and map them to [local and remote responsibilities](backend-architecture.md#operation-contracts).
   Define separate actions for new repairs, recovery of an original repair
   ID, recovery of a missing item with all its repairs and full replacement.
2. Define versioned request envelopes, allowed keys, size bounds, digest
   rules, response categories and redaction. Specify additive server schema
   changes and backward-compatible reads for both the candidate and fallback.
3. Share the rules in [collection.ts](../src/collection.ts), [items.ts](../src/items.ts),
   [repairs.ts](../src/repairs.ts) and [money.ts](../src/money.ts). Build
   the same fictional fixture set for browser and server validation.
4. Specify cookie and page proof binding, revoke-only cleanup, grant states,
   counter fencing, status and deletion code contracts. Distinguish
   owner requests from external cleanup. Bind each job to its trigger,
   authority, ID and target epoch. Only owner jobs receive code digests.
   Specify restricted setup, activation ID, promoted epoch, retired
   epoch and irreversible
   write cutoff. Keep quota reservations distinct from household transactions.
   Document time and size limits, transition guards and safe logging.
5. Freeze the [compatibility matrix](backend-plan.md#format-6-compatibility).
   Test all four allowed statuses, absence, status-only changes in both
   directions, invalid values and Scheduled with a missing or invalid date.
   Reject a status key on versions 2 and 3 and a serial key on version 2.
6. Share the [maintenance rules](backend-plan.md#maintenance-and-repair-actions)
   and document local-day validation on delayed requests. Reject schedules
   before format 5 and history before format 6. Cover absent arrays,
   invalid empty arrays, duplicate IDs within a list, valid reuse across
   items, orphaned history, invalid intervals and the 2 MiB boundary.

**Accept when** both runtimes accept and reject the same fixtures. Version 1
local keys via legacy export and files in formats 2 through 6 round-trip through format 6 without
changing IDs, leading zeroes, blank serials, archived state, ordered warranty
pairs, dates, costs, repair links, optional status, tasks or history.
Never fabricate a completion while upgrading an older file.
Require identical canonical digests across runtimes. Test duplicate IDs, missing
parents, malformed fields and each size and count boundary. Include a
fixture with a renamed, archived parent and multiple repairs missing from
the destination. Only the selected repair may enter the request. Keep account
metadata out of exports. If the file schema must change, stop and review
migration, fixtures, backup compatibility and rollback together.

## M2B

### Establish account and session isolation

1. Restrict hostnames, routes, runtime permissions and secret access.
   Configure static and API headers separately. Isolate previews and
   ensure private objects have no public endpoint.
2. Follow [setup and promotion](backend-plan.md#first-activation-and-session-promotion).
   Test setup credentials against every active route. Interrupt after
   reservation, initialization, promotion and cookie exchange. Retry with
   a fresh login. Race two tabs, expiry and abandoned-signup cleanup.
   Enforce the [authorization matrix](backend-plan.md#authorization-and-abuse-prevention)
   before every protected operation.
3. Exercise expiry, sign-out, remote revocation and fresh authentication
   for sensitive actions. Recheck account identity and session context
   on tab restoration, account switches and late responses.
4. Test [offline sign-out](backend-plan.md#shared-devices-and-pending-sign-out)
   with blocked storage, a suspended sibling, history navigation, reload,
   browser restart and delayed cleanup after a second login. Disable
   Firebase verification and revocation separately during active use.
5. Exercise an existing Google session after MendMap sign-out. Prove
   automatic re-entry is disabled. Require explicit account confirmation
   and a fresh, action-bound proof for sensitive changes. Test a different
   UID, refresh without new authentication, stale challenge, canceled
   chooser and Google reuse without a password. Confirm that declaring
   a shared signed-in profile offers only isolation guidance or demo.

**Accept when** two fictional users with identical item IDs cannot read,
modify, export, recover or delete each other's data. A repair supplied
by one owner cannot target another owner's household even if both have
the same parent ID. Simultaneous activation
creates one household and consumes one slot. Setup expires within five
minutes and never opens records. Only the verified active epoch receives
new credentials. Reusing setup after promotion fails. Canceled actions,
identity changes and stale proofs produce no sensitive side effects.
Missing identity, wrong project, expired or revoked
sessions, invalid origin, missing CSRF proof and unavailable validation
all deny access. Test the 30-minute idle and eight-hour absolute limits
with a controlled clock. No private payload survives sign-out in caches,
browser persistence or the next user's view. A cookie alone opens nothing.
Offline sign-out wipes the page immediately and stays unconfirmed until
verified. Revoke-only cleanup cannot touch a new binding. Failed provider
checks lock reads, writes and export. Re-entry rechecks identity and state.

## M2C

### Make changes atomic and retries safe

1. Build authorized reads and revision checks, then item and repair
   creation, edits, archiving, both recovery actions and full replacement.
   For [one missing repair](backend-architecture.md#recover-one-missing-repair),
   recheck the current parent, shared ID namespace, destination revision,
   generation and resulting household limits inside the transaction.
2. Follow the [save sequence](backend-architecture.md#save-and-reconcile).
   Validate the latest state inside the household transaction. Persist
   the change, new revision and bounded receipt together.
3. Return safe field errors, conflicts and operation status. Define what
   happens before dispatch, after a lost response, on receipt expiry
   and when recovery invalidates old operations. Persist one pending
   operation per household before granting it. Serialize expiry, cancel
   and submit with the counter check and reject delayed reservations.
4. Implement [maintenance writes](backend-architecture.md#maintenance-writes).
   Race task removal, item edits and completion corrections from two
   devices. Inject a failure between the history and schedule changes.
   Verify neither persists. Replay a successful Mark done after losing
   its acknowledgement and verify one completion and one revision.

**Accept when** unrelated concurrent edits survive, stale edits and previews
cannot overwrite current data and a replaced household rejects stale creates.
Simulate failure before commit and lost acknowledgement after commit.
The first leaves the old state, the second reconciles to exactly one
change. Test exact replay, changed input, expired authorizations, full
receipt storage and a missing receipt without blind resubmission.
Race two attempts to recover the same repair. Require one committed
addition, an unchanged parent and no duplicate on replay. Drop the grant
reply, reload, race a delayed reserve and submit from two tabs, then race
cancel and expiry at five minutes. Repeat after 24-hour receipt cleanup
and after restore. A competing ID cannot start while an earlier attempt
may commit. Prove the server fence closes an unknown attempt before a new
decision. Deletion and sign-out remain available.
Race every grant and commit path against the [household seal](backend-plan.md#deletion-write-cutoff).
Include delayed writes that passed registry authorization and committed
receipt replays. Assert no mutation or disclosure after sealing. A write
that commits first must be part of the subsequent purge.

## M2D

### Establish operational safety

1. Apply [free-tier controls](backend-plan.md#automatic-safeguards-against-traffic-spikes)
   to anonymous traffic, admission, object calls, write reservations and
   storage growth. Include the cost of counters and cleanup.
2. Implement resumable [owner deletion](backend-architecture.md#deletion-and-recovery).
   Start with an existing Firebase user. Verify denial, seal, revocation,
   household purge, Firebase removal and final verification in that order.
   Interrupt every step. Rehearse provider outages, registry loss and
   restoration of a pre-deletion copy.
3. Rehearse emergency access, operator lockout, credential rotation,
   incident response and recovery of an isolated fictional household.
   Confirm the staffed fallback for any unapproved scheduled work.
4. Lose the owner acknowledgement and finish the original job. Test
   the saved code without cookies, wrong and revoked codes, expiry at
   seven days, throttling, status during provider failure and log redaction.
   Verify no record or write access and no token in browser history.
5. Remove the primary operator for a shift. Name the backup and exercise
   the restricted queue, bounded retries, checks at least every 12 hours,
   escalation by 24 hours and immediate escalation on lost visibility.
6. Disable the registry, then simulate missing or corrupt state. Verify
   blocked access, preserved jobs, no automatic reinitialization and
   independent journal reconciliation before any approved recovery.
7. Pause after registry denial, lose the seal reply and restart cleanup.
   Race with a previously authorized repair recovery and replacement.
   Verify a repeat job for the retired epoch cannot affect a new lifetime.
   Block purge until the matching seal is proven. Check completion only
   after active records, receipts and identity are gone.
8. Simulate the registry reaching 600 MB while the account remains below
   3 GB. Reverse the constraints. Repeat with stale readings, allocation
   failures and delayed cleanup. Check safety reserves and reopening.
9. Rehearse [external identity reconciliation](backend-architecture.md#external-identity-reconciliation)
   with a present user, disabled user, timeout, wrong project, quota
   failure and confirmed absence. For confirmed absence, test with and
   without documented authority. Reintroduce the identity or change the
   epoch before cleanup. Race an existing owner job and lose the seal reply.

**Accept when** simulated 60%, 75%, 85%, 95% and exhausted quotas produce
the [planned responses](backend-plan.md#automatic-safeguards-against-traffic-spikes).
Either storage constraint blocks expansion independently. Registry pressure
pauses admissions and protects reserved space for revocation and deletion.
Failed allocations never reset records or falsely acknowledge deletion.
Only a verified, authorized external case with a matching seal may purge.
A lookup error or disabled identity never triggers deletion. External
reconciliation never deletes a Firebase user or issues a status code.
An existing owner job resumes once without a second purge. No owner job
requires prior identity removal. Both paths preserve deletion markers.
No test enables billing or weakens authorization. An interrupted deletion
stays blocked, retries finish safely and unresolved jobs escalate at
24 hours. Deleted accounts stay inaccessible after restore. Time the
logical-corruption drill against the 24-hour target and record actual
data loss. If the deletion journal cannot be trusted, prohibit registry
rollback. Use fictional exports to rehearse the recovery procedure here.
M3B separately qualifies the user-facing viewer. Only a valid code reveals
coarse job status. Expiry cannot cancel cleanup. Missing staffing or
unverified registry integrity prevents reopening.

## M3A

### Connect the app to the private household

1. Move persistence behind the asynchronous [repository](../src/repository.ts).
   Keep hash navigation, household selection and screen visits in
   [App.tsx](../src/App.tsx). Keep form drafts in their owning components.
2. Add account controls, locked and offline states, stale-data warnings,
   pending and uncertain saves, conflict review and session recovery.
   Keep the demo isolated in memory. Test account confirmation, isolated
   window guidance, pending sign-out and the warning that Google can
   remain signed in. Verify repair status never changes warranty status.
   Test upcoming and attention lists across local midnight, rescheduling,
   absent status, archive and reopening on a second device.
3. Run the [repair-call journey](backend-architecture.md#repair-call-on-a-second-device).
   Check optional local document review, search, the timeline, repair
   message, comparison and archive on both devices. Exercise **View details**,
   **Reschedule** and **Mark completed** against similar repairs with
   different IDs. Keep the original event day and parent intact.
4. Run the [maintenance cases](#maintenance-acceptance-cases). Verify
   reminders on the second device after refresh. Check expiry during
   correction, discard protection and same-account draft recovery.

**Accept when** a name-only item survives reload and reopens after fresh
sign-in on another device. Exercise sign-out while saving, restart and
account switch with the M2B cases. Contacts appear first. The whole-item
date alone drives status through the local end day and the provider
decides coverage. Preserve
service and event dates separately. Only actual repair costs persist.
No document, excerpt, unselected suggestion, search, draft or comparison
input leaves the device. A delayed response never changes a later screen
or closes a newer editor. A different account cannot inherit a draft.

## M3B

### Move and recover existing records

1. Verify the original-address export using a fictional household. Build
   the local viewer and read-only comparison before adding any uploads.
2. Connect [explicit recovery and replacement](backend-architecture.md#move-or-recover-records)
   to the reviewed destination. Require fresh authentication and confirmation.
   Offer individual repair recovery only for an eligible missing repair.
   When its parent is missing, explain how to review item recovery instead.
   Explain removal counts and the consequence of an empty replacement.
   Compare nested rows by item and row ID. Preview a version 4 file
   that removes schedules and history and a version 5 file that keeps
   tasks but removes history. Check that cancel leaves both copies intact.
3. Compare the post-commit readback and second-device export against the
   expected normalized records. Rehearse recovery with both providers
   and the app origin unavailable. Use the saved, checksum-verified
   [standalone viewer](backend-plan.md#independent-access-and-lost-accounts)
   and backups in formats 2 through 6. Test hostile text and unsupported files.
4. Simulate permanent Google account loss. Check Google recovery guidance,
   then use a newly verified eligible account, private backup, destination
   preview, confirmation and read-back. Repeat without a backup and with
   closed admissions. Never transfer data by email or reopen the old UID.

**Accept when** preview, cancellation and invalid input upload no file
contents. A missing item, its schedules, its completion history and all
linked repairs recover together without changing newer records.
A missing repair can also be added by itself
to its current parent. A collision, stale preview or limit violation
adds nothing. Empty replacement works only after explicit confirmation.
The source stays intact. Connected files, old permissions and snapshot
history never migrate automatically. Document the unencrypted download
and the risk of edits diverging at the old origin. The saved viewer
opens from local files and shows contacts, repair status, repair history,
maintenance schedules and completed work.
It preserves absent status as **Not recorded** and makes no
requests or persistent writes. Test mobile and desktop file restrictions
and the offline JSON fallback. Record unsupported platforms and loss
since export. No identity or backup means no recovery promise.

### Maintenance acceptance cases

Use fictional data. Run rule fixtures at M2A, transaction cases at M2C,
the browser and transfer paths at M3A and M3B and all cases at M3C.

| Scenario | Evidence required |
| --- | --- |
| Reminder lifecycle | Multiple tasks sort by due date. Pause, resume, archive and reopen preserve saved dates. Renaming keeps prior names. Removing a schedule keeps history. A new same-name task inherits nothing. |
| Completion | January 31, 2028 plus one month yields February 29. Missing and future inputs fail. An open dialog retains its selected date across midnight. Logging older work keeps the current due date. |
| Correction | With a manually moved reminder, leave Keep selected, then repeat with the calculated option. Check notes only, tied dates, an older entry becoming latest, a paused task and a removed task. Preserve unrelated data and repair totals. |
| Deletion | Cancel returns focus. Enter in the date field cannot delete. Require explicit button activation. Offer recalculation from remaining work or review a due date for the only entry. Omit the empty list and retain the schedule. |
| Concurrency | Reject stale sibling edits. Test cancel before dispatch and resolution after dispatch. After a lost response or replay, compare the full item and receipt on both devices. |
| Portability | Recover a missing item with schedules, history for removed tasks and repairs. Recover a repair separately without transmitting or modifying the parent. Verify nested IDs, names, dates, intervals, pause flags and notes after export, replacement and offline viewing. |

### Individual repair acceptance cases

Run these against fictional files in formats 2 through 6. Use the same owner on
two devices and a second owner with overlapping IDs. Compare the before
and after exports and inspect the request body with fictional markers.

| Case | Required result |
| --- | --- |
| Two missing repairs, one selected | Only the selected repair and operation metadata are sent. Preserve its ID, parent ID, part, issue, contact, ticket, both dates, outcome, status when present, actual cost and currency. All other records remain identical. |
| Version and status | Older repairs remain unset. For formats 4 through 6 recover each valid status and an unset repair separately. Reject status in older files and Scheduled without a valid date. Verify the resulting timeline, dashboard, viewer and format 6 re-export. |
| Status-only difference | Report a changed repair when status is added, changed or cleared. Never offer individual recovery for an existing ID. |
| Renamed or archived parent | Match by original ID and display the current name and archive state. The parent stays unchanged. The repair appears in event-date order after reload and on the second device. |
| Wrong or absent parent | A same-name item with a different ID never qualifies. Offer item recovery for a missing parent. If a repair occupies the parent ID, block recovery. |
| Collision or limit | Reject an ID held by an item or repair, malformed data, more than 10,000 repairs or over 2 MiB. No partial writes, replacement or ID regeneration. |
| Review and cancellation | Verification has no write action. Cancel or Escape before submission uploads nothing and returns focus. A changed file, account, generation or revision invalidates confirmation. |
| Concurrent save or interrupted response | Reject stale state. Reconcile a dropped acknowledgement against the receipt and current household. One operation adds at most one repair. A late reply cannot redirect another visit. |
| Privacy and access | Refuse missing, expired, revoked or wrong-owner proof. Require renewed authentication when older than five minutes. No raw file, unrelated record or diagnostic value reaches the service. |

## M3C

### Qualify a release candidate

1. Identify the reviewed commit, locked dependencies, schema revisions,
   production settings and fallback build. Review access, dependency
   advisories, redaction, privacy notice and migration guidance.
2. Run the [repository checks](../README.md#tests-and-checks) from a clean
   checkout. Install with `npm ci`, then run `npm test`, `npm run lint`,
   `npm run build` and `npm run test:browser` in default and touch WebKit
   modes against that build. Add server type and integration checks as
   implementation work. Exercise native locks, reload and sibling tabs on
   the legacy path. The [existing CI workflow](../.github/workflows/ci.yml)
   runs Chromium on pull requests and main. Keep touch WebKit, physical
   phones and hosted checks distinct from that job.
3. Check keyboard paths, headings, focus, errors, announcements, 4.5:1
   normal text contrast, reduced motion, 320 CSS pixel reflow and axe.
   Test physical phones, screen readers and private browsing separately.
4. Run the [maintenance cases](#maintenance-acceptance-cases) and every
   [individual repair acceptance case](#individual-repair-acceptance-cases)
   on the release candidate. Include a keyboard-only recovery and screen-reader
   checks of the confirmation, cancellation, error and success announcements.
5. Simulate a failed rollout, read-only operation and rollback. Verify
   the same records and access decisions using the compatible fallback.
   Require format 6 read and export with recorded and absent statuses,
   schedules and history. Block rollout if rollback requires losing a
   field or relying on a reader limited to formats 1 through 5. Repeat both deletion sequences, the write cutoff and
   shared Google session drills.
6. Replace M1 simulations with observed costs for complete journeys.
   Repeat M2B provider failures and the M0 documentation handoff.
   Check all [review gates](#review-gates)
   due so far. Record open conditions for the next rollout separately.

**Accept when** the [verification checklist](backend-plan.md#verification-checklist)
has dated evidence for the exact candidate, with no unresolved release
blockers. The first release must have a tested read-only cloud fallback.
The old static site cannot substitute for a cloud rollback.

## Pilot and release decisions

Apply the [same capacity test](backend-plan.md#measure-the-entire-request-path)
at every increase. Use observed traffic by journey. Reconcile initial
and final access checks, household operations, retries and quota accounting
against provider counters. Include anonymous and other account usage.
Keep normal demand below 60% of **each** allowance.
Check the 600 MB registry budget and
the shared 3 GB budget independently, counting registry bytes only once.
A threshold hit pauses expansion pending review. Use synthetic load
with fictional accounts for stress cases.
Keep production records out of test environments.

### M4A

**Internal rehearsal · 25 fictional owners.** After separate deployment
authorization, restrict access, exercise all 25 accounts, confirm two-device
recovery and simulate loss of the primary operator. Repeat a cold login after
an idle period. **Pass** with a reconciled cost report, a successful
incident drill, no cross-account exposure and evidence that the 250-owner
pilot fits. Before any real household require a signed, dated record
covering privacy and security owners, permitted regions, provider terms,
storage and transfers, retention, approved notice, tested correction and
deletion contacts, and staffed primary and backup coverage. No unresolved
region may enter the pilot. Repeat for changed terms or audiences.

### M4B

**Private beta · Up to 250 consenting owners.** Invite in batches, confirm
support and deletion procedures and review aggregate counters daily.
Rehearse a busy day with 250 active fictional owners. **Pass** when the
release owner can explain observed storage, CPU, latency, requests, writes
and failures against the model and can justify the 1,000-registration cap.
Resolve all loss, isolation, false-success and recovery incidents first.

### M5A

**Public beta · Up to 1,000 households.** Obtain separate approval for
the exact package and public audience. Publish cost, privacy, migration
and outage guidance. Repeat fictional smoke tests at the live address.
Exercise the 250-daily-owner operating target independently of actual
signup counts. **Pass** when enrollment stops at the cap, revocation and
export work, and peak projections support 5,000 households.

### M5B

**Public release · Up to 5,000 households.** Expand gradually. Check
actual storage growth, write volume, throttling and support load. Rehearse
a 1,000-daily-owner workload using the measured mix. **Pass** only if the
10,000-owner forecast stays below every planning threshold, including
60,000 daily object requests, 600 MB in the registry and 3 GB across
the account, and a burst triggers safe restrictions. Equality stops
expansion. Keep the lower cap until measured headroom is available.

### M5C

**Conditional expansion · Up to 10,000 households.** Raise the cap only
after the preceding decision. Verify the real peak stays inside the model.
At 10,000 registrations the registry allowance averages at most 60,000
bytes each before fixed costs, shared usage and safety reserves.
Keep quota, billing and dependency reviews active. **Pass** when the
owner records a sustainable cap with incident and recovery evidence.
Keep the lower cap if needed. Any further growth requires a fresh review.

**Independent exit decision.** Start the [legacy export window](backend-plan.md#legacy-site-exit)
only after M3B, accessible destination and guidance, verified free hosting
and approval. The release owner records origin, account tier, source,
verification date, exact free start and end dates and the final reminder.
Recheck before announcing a 90-day window. Unknown cost or continuity
pauses cutover. Preserve export guidance while available. Rehearse export
before any change to the original address. No blind redirects, renewal
or automatic retirement. Retirement requires its own authorization.

## Decision register

| Decision to record | Owner and deadline | Default while unresolved |
| --- | --- | --- |
| Google-only access, new origin, launch regions and responsibility for user data | Product and privacy owners at M0 | Browser-only MVP |
| Free accounts, legacy hosting costs and approved test scope | Release owner at M0, recheck at each expansion | No provisioning, payment or retirement |
| Credential method, mobile sign-in path and acceptable CPU margin | Security and technical leads at M1 | Stop before full build if unproven |
| Format 6, repair and maintenance rules and compatible fallback | Product and data leads at M0 and M2A | No schema freeze or lossy downgrade |
| Setup promotion and supported Google sign-in context | Security lead at M1 and M2B | Deny unverified access and exclude shared signed-in profiles |
| Write cutoff and independent registry headroom | Backend and operations leads by M2D | No purge without seal proof or expansion without capacity |
| Operation expiry, receipt capacity and admission budgets | Backend and operations leads before M2C and M2D | Refuse unsafe writes or enrollment |
| Operator backup requirement, deletion journal and recovery staffing | Product owner at M0, operations proof at M2D | No unsafe rollback or unstaffed launch |
| Final production package, rollback build, audience and permitted automation | Release owner at M3C and each release | No push, public deployment or automation without its own authorization |
