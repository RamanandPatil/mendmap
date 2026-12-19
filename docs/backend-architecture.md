# MendMap backend architecture and sequences

**December 19, 2026 · Proposed design.** Read the
[backend plan](backend-plan.md) for policy, the [roadmap](backend-roadmap.md)
for delivery and [current architecture](architecture.md) for shipped and
local behavior. These diagrams describe future interactions. No cloud
endpoint, provider account or hosted result is implied.

[System](#overall-architecture) · [Data](#ownership-and-storage) ·
[Interfaces](#operation-contracts) · [Login](#sign-in-and-activation) ·
[Repair call](#repair-call-on-a-second-device) · [Save](#save-and-reconcile) ·
[Maintenance](#maintenance-writes) ·
[Migration](#move-or-recover-records) · [One repair](#recover-one-missing-repair) ·
[Expiry](#session-expiry-and-account-changes) ·
[Owner deletion](#deletion-and-recovery) ·
[External identity loss](#external-identity-reconciliation) · [Outages](#outage-and-rollback)

## What changes

| Concern | Browser version at commit `46ff175` | Proposed account version |
| --- | --- | --- |
| Backup format | Local build exports format 6. The documented public Site exports 3. | Read files 2 through 6 and export 6. Preserve optional status, tasks and completion history. |
| Maintenance | Item-owned schedules and dated history under Web Locks | Same rules under an item fingerprint and a single household transaction |
| Authoritative records | Original origin and browser profile | One private household per activated Firebase identity |
| Saving | Web Lock and validated local replacement | Authorized request followed by a transaction in the owner's private store |
| Other devices | Manual JSON transfer | Sign in and read the last committed revision |
| Other tabs | Browser storage events | Invalidation signals and fresh reads on focus or reconnect |
| Recovery | Restore a household, item or repair from a local file or optional snapshot | Restore a household, item or repair from a chosen file after local review and explicit confirmation |
| Files and drafts | Reader and forms on the device | Same boundary. Only saved fields cross to the household service |
| No network | Existing loaded app can access its browser records | No cloud access. Use a previously saved standalone viewer and private JSON export |
| New document | Original profile can open local data | Interactive sign-in required, even on reload. In-page navigation retains the session |

**December 14 scope decision.** The first backend release includes
[recovering a missing repair by itself](../README.md#recover-one-missing-repair).
Use [individual repair recovery](#recover-one-missing-repair) when the
destination already has its parent. Use missing-item recovery when the
parent is absent. The [format 6 target](backend-plan.md#format-6-compatibility)
matches the December 19 browser commit. Confirm the release schema at M0.
Retain the original export for owners with readers through format 5.

## Overall architecture

The browser can reach the public site and identity provider. Only the
gateway can dispatch normal account requests to private storage. Each
private store is a SQLite-backed Durable Object. The registry controls
admission and sessions. The household object owns all saved repair data.

```mermaid
flowchart TB
  subgraph Device["Owner device"]
    App["React app and repository"]
    Local["Local reader, demo and drafts"]
    File["Private JSON · read 2 through 6 · export 6"]
    File -->|Offline read only| Viewer["Saved standalone viewer"]
    Local -->|Selected fields| App
    App <-->|Manual transfer| File
  end
  Pages["Cloudflare Pages · static files"] -->|App and reader assets| App
  App <-->|Explicit account choice| Auth["Firebase Authentication"]
  App <-->|Same-origin HTTPS| API["Pages Functions · API gateway"]
  API <-->|Verify identity and revocation| Auth
  subgraph Private["Private Worker bindings"]
    Registry[("Registry · setup, sessions, jobs · 600 MB budget")]
    Home[("Household · format 6, grants and deletion seal")]
  end
  API <-->|Access check, quota and final recheck| Registry
  API <-->|Reserve, commit or seal| Home
  Operator["Restricted operations"] -->|Reconcile deletion jobs| Registry
  Operator -->|Verify seal and purge| Home
  Operator -->|Verify UID or complete owner deletion| Auth
  classDef guard fill:#164d43,stroke:#164d43,color:#fff
  class API guard
```

- **Local only.** The demo never calls a household endpoint. The reader
  processes PDFs and images locally. Raw text, excerpts, unchecked values,
  search, draft messages and calculator inputs have no API field. The
  owner chooses when to open a contact link or copy a request.
- **Public boundary.** Serve static assets separately. Validate host,
  origin, method, body size, cookie, memory-only page proof and CSRF token
  on account changes. Revoke-only cleanup and status by deletion code have
  separate restricted contracts. Neither can issue a session or read records.
  Never accept an owner or household selector from the client. Reject
  malformed API responses and prevent private caching.
- **Private boundary.** The gateway derives the object from environment,
  project and verified user ID. The household verifies the owner and active
  account epoch again. The two stores have independent transactions.
  No database credential or administrative route is available to the app.
- **Capacity.** Every object has its own [600 MB planning ceiling](backend-plan.md#registry-storage-budget)
  inside 3 GB total. The shared registry includes setup grants, sessions,
  counters, markers and job backlog. Check bytes before allocation. Stop
  admissions on stale usage or registry pressure. Protect cleanup space.
  Count separate calls to the same object individually in the
  [daily estimate](backend-plan.md#daily-activity-estimates).
- **Operations.** A separately authorized operator handles interrupted
  deletion and recovery. Environments use distinct identities, bindings
  and secrets. Preview builds never see production data. See the
  [deployment controls](backend-plan.md#production-access-and-deployment).

## Ownership and storage

Items, ordered warranty rows, tasks, completions and repairs live
inside one validated format 6 collection. The diagram does not prescribe
individual SQL tables for them. Individual recovery adds one repair to
the existing item identified by its original ID. It creates no item,
changes no parent and requires no new storage entity.

```mermaid
erDiagram
  IDENTITY ||--o{ SETUP_SESSION : requests
  IDENTITY |o--o| ACCOUNT : activates
  ACCOUNT ||--o{ SESSION : authorizes
  ACCOUNT ||--o| HOUSEHOLD : owns
  ACCOUNT ||--o| DELETION_JOB : tracks
  HOUSEHOLD ||--o{ OPERATION : serializes
  OPERATION ||--o| RECEIPT : closes
  DELETION_JOB ||--o| CODE_DIGEST : permits_status
  HOUSEHOLD ||--o| DELETION_SEAL : blocks_writes
  HOUSEHOLD ||--o{ ITEM : contains
  ITEM ||--o{ WARRANTY_ROW : orders
  ITEM ||--o{ REPAIR : links
  ITEM ||--o{ TASK : schedules
  ITEM ||--o{ COMPLETION : records
  TASK |o--o{ COMPLETION : groups_when_present
  TASK {
    string id "Unique within item tasks"
    string task
    string due
    int months
    string notes
    boolean paused
  }
  COMPLETION {
    string id "Unique within item history"
    string taskId "Retained after schedule removal"
    string task "Name at completion"
    string completed
    string notes
  }
  REPAIR {
    string status "Optional since format 4"
    string serviceDate "Required when Scheduled"
  }
```

A deleted identity may leave a restricted registry marker and job.
That state permits only cleanup and code-scoped status, never login.


| Value | Owner and purpose | When it changes |
| --- | --- | --- |
| Identity | Firebase provides a stable user ID within its project. Email is for display. | A different provider identity never inherits a household by matching email. |
| Setup session | Short-lived, UID-bound proof for status, acceptance or exit only. | No epoch or household access. Consume on activation. Expire after five minutes. |
| Account epoch | Registry reserves a candidate epoch for one activation and verifies the initialized household. | Promote after verification. Retire on deletion. A new lifetime requires a fresh epoch. |
| Deletion seal | Household stores the retiring epoch and job ID under its write lock. | The durable seal rejects all later writes for that lifetime, including already issued grants. |
| Session binding | Registry binds cookie and page proof digests to the verified owner and epoch. | Interactive sign-in, expiry, rotation and revocation. Never recover page proof from a cookie. |
| Household generation | Private object distinguishes one collection lifetime from another. | Full replacement or operational restore invalidates old drafts, even with reused record IDs. |
| Revision | Household version used for refresh and whole-preview checks. | Advance on each new committed household change. Compare with generation. |
| Record fingerprint | Digest of a normalized original item or repair. | Include nested tasks and completions on item changes. Independent records can change concurrently. |
| Operation counter, grant and receipt | Bind ID, counter, owner, epoch, generation, action, digest, applicable precondition and deadline. | One pending grant for five minutes. Keep closed outcomes 24 hours. A retained counter rejects late grants. |
| Deletion job | Bind the trigger, authority, job ID and target epoch. Only owner requests have a code digest. | Resume the same job. Require confirmed absence and approved disposition before external cleanup. |
| Deletion code digest | Unique link to one owner-requested job outside the household. No identity or record access. | Revoke on exposure or expire seven days after acceptance. Job retention is independent. |

Use deterministic field order and the existing blank-serial and UTF-8
size rules. Preserve warranty, task and history array order, including same-day entries. Keep the file version distinct
from the API and server schema versions. Only the [collection fields](architecture.md#record-model-and-rules)
enter a backup. Ownership, receipts, deletion markers and credentials
never enter a downloaded collection.

## Operation contracts

These are logical operations for M2A. Route names and request schemas
remain implementation decisions. Use generic paths without record values.
Every protected call independently checks identity, registry eligibility,
session context and budget. Mutations also require origin and CSRF checks.
Later diagrams abbreviate these steps as an authorized request.

| Operation | Minimum input | Successful result | Failure handling |
| --- | --- | --- | --- |
| Start sign-in | Pre-login challenge, explicit account confirmation and fresh Firebase proof | New owner gets setup only. A returning active owner gets a new bound session. | No access for ambiguous, canceled or ineligible sign-in. |
| Activate | Same verified UID, setup proof, CSRF, notice version and activation ID | Verify one household, promote epoch, consume setup and issue fresh active credentials | Resume under original ID on fresh sign-in. Never upgrade a setup token in place. |
| Read or refresh | Session and optional known revision plus generation | Valid collection or unchanged acknowledgement | Lock on lost identity. Report unavailable data separately from an empty household. |
| Create or edit | Operation authorization, generation, intended fields, parent for repair and original fingerprint for changes | Record ID and new revision | Reject invalid parents, stale originals and changed replay inputs. |
| Change maintenance | Operation authorization, generation, item ID and fingerprint, action, targeted IDs and reviewed fields | One item update, revision and receipt including any generated ID | Reject stale item, wrong parent, invalid date or reminder choice. No partial update. |
| Verify or export | Fresh authorized read followed by local work | Local comparison or readable format 6 download including schedules and completion history | A failed read prevents claiming a match or a current export. |
| Recover a missing repair | One normalized repair with original ID, parent ID and optional status | Append once, advance revision, keep generation and return receipt | Reject missing parent, invalid status or service date, ID collision or stale state. Never mint a new repair ID. |
| Recover a missing item | One absent item with all nested records and linked repairs | Add the complete group atomically and read back | Reject the group if any member conflicts or exceeds a limit. |
| Replace household | Entire reviewed normalized collection | Replace atomically, rotate generation and read back | Reject a stale preview. Report a post-commit mismatch separately from a rejected write. |
| Reserve a write | Verified session, request ID, observed counter, digest and preconditions | One durable pending operation with signed grant | Reject a stale counter or competing reservation. No grant if outcome space is full. |
| Resolve or cancel | Verified session and operation ID or latest state after reload. Use a protected POST for state changes. | Serialized result, counter and revision. Cancel only a matching pending ID. | Unknown blocks another attempt until the old request is fenced and reconciled. |
| End session | Cookie-bound challenge and CSRF proof. Fresh owner proof for remote revocation. | Revoke only matching binding and expire its cookie | Lock immediately and show pending until confirmed. |
| Delete own account | Fresh owner proof, code digest and confirmation | Deny access, record job and seal. Verify session revocation and purge before removing the Firebase identity. | On lost acknowledgement use the original code. Keep pending until every step is verified. |
| Reconcile missing identity | Restricted operations only, verified project, UID, epoch and independent authority to purge | Isolate while checking. If cleared for cleanup, seal and purge only the retired lifetime. | Never delete a Firebase user here. Preserve records on uncertainty. |
| Check deletion | Code only in same-origin POST body, no cookies | Coarse status for one job | Rate-limit and return generic unavailable for invalid, expired or revoked codes. |

All three restore actions require explicit confirmation, same-owner
authentication within five minutes, the reviewed revision and generation,
an action-specific operation authorization and a digest of the selected
payload. The server recomputes that digest before accepting the change.

**Proposed error categories.** Use 401 for missing or expired authentication,
403 for denied actions, a generic 404 for inaccessible records, 409 for
stale state or conflicting operation input, 413 for size, 422 for field
validation, 429 for throttling and 503 for temporary unavailability.
Return safe field references and retry guidance. If transport fails after
dispatch, the outcome remains unknown until reconciled.

## Sign-in and activation

Sign-in identifies a visitor. Only [completed activation](backend-plan.md#first-activation-and-session-promotion)
permits the private session. Begin in an owner-controlled profile. A
shared computer requires a separate profile or fresh private window.
A remembered Google account can be selected without entering a password.

```mermaid
sequenceDiagram
  participant B as Browser
  participant F as Firebase
  participant G as Gateway
  participant R as Registry
  participant H as Household
  B->>B: Start locked and explain shared-device rules
  B->>G: Request one-time challenge
  G-->>B: Short-lived challenge
  B->>F: User explicitly chooses a Google account
  F-->>B: ID token in memory
  B->>B: Confirm selected account or stop
  B->>G: Present token and challenge
  G->>F: Verify identity, freshness and revocation
  G->>R: Check eligibility and registry space
  alt Eligible new owner
    R-->>G: Setup only, no active epoch
    G-->>B: Restricted setup proof and CSRF
    B->>G: Accept notice with setup proof and ID
    G->>F: Recheck same live identity
    G->>R: Reserve one slot and candidate epoch
    G->>H: Initialize once under activation ID
    H-->>G: Verified household and epoch
    G->>R: Promote verified epoch and consume setup
  else Returning active owner
    R-->>G: Existing active epoch
  end
  G->>F: Complete one-time session exchange
  G->>R: Bind new proofs only if epoch still active
  G-->>B: Fresh cookie, page proof and CSRF
  B->>G: Dashboard with cookie and page proof
  G->>F: Check cookie and revocation
  Note over G,H: Dashboard only · three separate object requests
  G->>R: 1. Verify proof, active epoch and budget
  G->>H: 2. Read as verified owner
  H-->>G: Validated household
  G->>R: 3. Recheck access before disclosure
  G-->>B: Private response with revision
```

Only successful paths continue. No automatic sign-in. A denied setup,
unverified household, expired proof or failed promotion cannot issue a
private session. On lost replies, sign in again and resume the existing
reservation or verified account. Two tabs cannot consume two places.
Clear client Firebase state after exchange or exit. Repeat online checks
on protected calls. A cookie or a setup token alone opens nothing.

Count the dashboard separately from sign-in. One API request uses two
registry calls and one household call when each starts its own RPC session.
Count Firebase verification separately. At M1 compare the traced calls
with actual provider counters. Preserve the final check even under load.

## Repair call on a second device

```mermaid
sequenceDiagram
  participant A as First device
  participant S as Authorized service
  participant B as Second device
  A->>A: Type a name and optional details
  opt Local document review
    A->>A: Read file and choose editable fields
  end
  A->>S: Save approved item fields
  S-->>A: Committed item ID and revision
  B->>S: Sign in as same owner and read
  S-->>B: Items with schedules and history, plus repairs
  B->>B: Find model, contact and relevant terms
  B->>B: Prepare message or compare prices locally
  B->>S: Log item ID, issue, event date and optional status
  S-->>B: Committed repair ID and revision
  opt Dashboard actions on the same repair ID
    B->>S: Reschedule a visit and set Scheduled
    S-->>B: Updated revision and repair
  end
  B->>S: Mark completed with optional outcome and actual cost
  S-->>B: Updated revision
  A->>S: Refresh on focus or reconnect
  S-->>A: Latest validated timeline
```

Each save below the service boundary follows [save and reconcile](#save-and-reconcile).
The owner makes the call. MendMap sends no provider request. A model
such as `007-FW` stays text. Partial component terms never imply whole-item
coverage. Only the local whole-item end date drives status. The temporary
comparison uses replacement price minus repair quote in one currency.

## Save and reconcile

This sequence applies to writes from either device. The receipt check
precedes the generation check for a valid replay of a committed replacement.
For a successful save, reservation and submission each use three object
requests as drawn. Add three for a separate protected read-back. A status
check, retry, login or settlement adds its own calls. Count only the
steps reached on a failed path.

```mermaid
sequenceDiagram
  participant B as Browser
  participant G as Gateway
  participant R as Registry
  participant H as Household
  B->>G: Request ID, counter, digest and preconditions
  G->>R: Check access and reserve quota
  G->>H: Reserve under lock only if epoch active and unsealed
  alt Exact known request
    H-->>G: Existing state with original deadline
  else Stale counter, pending competitor or full ledger
    H-->>G: Refuse new reservation
  else Eligible new request
    H->>H: Advance counter and persist pending
    H-->>G: Pending with five-minute deadline
  end
  G->>R: Recheck access before grant or outcome
  G-->>B: Grant or outcome only if still authorized
  opt Valid grant received and owner proceeds
    B->>G: Same ID, grant and selected fields
    G->>R: Recheck session, epoch and budget
    G->>H: Verified owner and bounded request
    H->>H: Reject sealed or wrong epoch
    H->>H: Match owner, grant and digest
    alt Exact committed replay
      H-->>G: Prior receipt even after replacement
    else Expired, canceled or conflicting
      H-->>G: Closed outcome without record changes
    else Live pending and valid
      H->>H: Commit state, revision and receipt together
      H-->>G: Committed outcome
    end
    G->>R: Recheck access before returning result
    G-->>B: Report result only if still authorized
  end
  opt Lost grant or result, reload or cancel
    B->>G: Reauthenticate if needed and check status
    G->>R: Recheck session and allowance
    G->>H: Serialize status or cancel with submit
    H-->>G: Counter, outcome and current revision
    G->>R: Recheck access before status disclosure
    G-->>B: Authorized outcome or unavailable
    alt Unknown
      B->>G: Request server fence before new attempt
      G->>R: Verify access and allowance
      G->>H: Fence stale counter under lock
      H-->>G: Current state or unavailable
      G->>R: Recheck access before disclosure
      G-->>B: Require review or remain blocked
    else Pending
      B->>B: Only identical retry or await closure
    else Closed
      B->>B: Refresh and reconcile result
    end
  end
```

An exact reservation retry returns the original deadline. Competing writes
wait. Pending allows only identical retry or confirmed closure. Cancellation
or expiry under lock prevents late commit. Unknown requires a server fence
against delayed reservations, fresh read and explicit review, even after
receipt cleanup. Never auto-resubmit. Check household and screen visit
before applying responses. See the [retry policy](backend-plan.md#uncertain-saves-and-duplicate-prevention).

## Maintenance writes

The [dashboard and item](../src/MaintenancePanel.tsx) share the same
[calendar rules](backend-plan.md#maintenance-and-repair-actions).
The [history dialog](../src/MaintenanceHistory.tsx) starts with the
original item. The account repository would replace the local write with
[save and reconcile](#save-and-reconcile). The following trace uses that
proposed protocol, including its authorization, cancellation and retry
checks. No separate scheduler, history table or background access is needed.

| Step | Browser | Private household |
| --- | --- | --- |
| 1. Review | Display the saved reminder. For corrections compute the latest day for this task after the proposed change. Keep the current date selected. | Return the complete item and generation on a fresh authorized read. |
| 2. Decide | Send only the action, target IDs and intended fields with the original item fingerprint and operation metadata. For a correction distinguish keep, use the displayed calculated date, and an explicit date after removing the only entry. | Bind the decision and reviewed date to the grant. Scope task and completion IDs to this item. |
| 3. Commit | Show pending until the operation resolves. | Check the original item under the write lock. Recompute the preview with the current interval. Reject a different result. Validate the entire collection and commit history, schedule, revision and receipt together. |
| 4. Reconcile | On response loss resolve the same operation. On conflict show the latest item and retain the draft for review. Refresh the other device on focus. | An exact retry returns the prior receipt. A competing change to this item requires fresh review. Never append a second completion. |

**Example.** A monthly task completed January 31, 2028 is due February 29.
The owner moves the reminder to March 10. Correcting completion to February 2
offers March 2 but keeps March 10 by default. If a second phone removed the
task first, the stale correction fails. Reopening the historical entry
allows corrections without restoring the task. Removing the final row
omits its array. Account deletion, repair status and spending are separate.

## Move or recover records

```mermaid
sequenceDiagram
  participant L as Legacy site
  participant O as Owner
  participant B as New browser app
  participant S as Authorized service
  O->>L: Download from original profile
  L-->>O: Keep original export in its source format
  O->>B: Choose a backup in formats 2 through 6
  B->>B: Validate source rules or stop
  B->>B: Normalize to 6 and preserve absent status
  B->>S: Read destination revision
  S-->>B: Current household
  B-->>O: Account, differences and counts of tasks and completions at risk
  alt Verify only or cancel
    B-->>O: Local result, no upload
  else Owner confirms one missing repair
    B->>S: One repair with IDs and recorded status if present
    S->>S: Verify existing parent and unused repair ID
    S-->>B: Atomic addition or rejection
  else Owner confirms missing item
    B->>S: Send item including tasks and history plus linked repairs only
    S->>S: Check revision, IDs, links and limits
    S-->>B: Atomic addition or rejection
  else Owner confirms replacement
    B->>S: Send reviewed normalized collection
    S->>S: Check revision and replace atomically
    S-->>B: New generation or rejection
  end
  opt Confirmed commit
    B->>S: Request current household
    S-->>B: Validated format 6 records and revision
    B->>B: Compare nested IDs, dates, notes, links and status presence
    B-->>O: Report match or stop on mismatch
  end
```

Each confirmed branch uses [the same grant and receipt](#save-and-reconcile).
Require fresh same-owner proof for every write. A changed destination
requires another preview. Compare tasks and completions by ID inside
each item. Show changed fields and counts of removals, including when
the incoming format lacks those arrays. Never copy schedule or history
data in a repair-only submission. Explicitly warn that an empty replacement clears
the household. Keep the original and an independent export. A mismatch
after commit needs investigation before retrying. No browser file handles
or snapshots move automatically. The [independent viewer](backend-plan.md#independent-access-and-lost-accounts)
uses no service calls. Lost Google access permits only verified recovery
through Google or a confirmed import into a new eligible account.

## Recover one missing repair

From **Household backup**, open **View differences** in the restore
preview and select an **Added** repair. The browser checks the current
parent before offering **Recover this repair**. The service repeats
the checks inside the transaction to catch changes made by another tab
or device. The [save sequence](#save-and-reconcile) also applies here.

```mermaid
sequenceDiagram
  participant O as Owner
  participant B as Browser
  participant G as Gateway
  participant H as Household
  O->>B: Select one missing repair
  B->>B: Check original parent ID in preview
  alt Parent missing or ID conflict
    B-->>O: Explain blocked action without upload
  else Existing parent and unused repair ID
    B-->>O: Show item, repair and status or Not recorded
    alt Cancel or Escape
      B-->>O: Return to preview without upload
    else Confirm recovery
      O->>B: Approve this repair only
      B->>B: Recheck source and session context
      B->>G: Fresh proof, counter, ID and digest
      G->>H: Reserve after registry checks
      H-->>G: Durable pending operation
      G-->>B: Bound five-minute grant
      B->>G: One repair with optional status and reviewed metadata
      G->>H: Verified owner, epoch and request
      H->>H: Check seal, proof, receipt and pending state
      alt Exact committed replay
        H-->>G: Original outcome, no second insert
      else Stale state, conflict or limit
        H-->>G: Reject without changing records
      else Valid new request
        H->>H: Validate status, dates and parent
        H->>H: Commit repair, revision and receipt
        H-->>G: Committed outcome
      end
      alt Response lost
        B->>G: Check status and current revision
        G->>H: Resolve under the same lock
        H-->>G: Outcome or pending state
        G-->>B: Block new attempt until reconciled
      else Rejected
        G-->>B: Explain conflict or validation failure
      else Committed or exact replay
        G-->>B: Return committed outcome
        B->>G: Authorized readback
        G-->>B: Current records and revision
        B-->>O: Show verified repair or report mismatch
      end
    end
  end
```

**What the owner sees.** Show the destination account, current item name,
ID and archive state, issue, repair ID, status or **Not recorded**, both dates, cost, currency and
ticket. A renamed or archived item still qualifies by ID. A matching name
alone never qualifies. When the parent is absent, offer review of the
whole missing item with its repairs. Never switch actions automatically.

**What commits.** After checking the owner and replay proof, verify the
reviewed generation and revision, resolve the original parent in the
current household and check the repair ID against both arrays. Validate
the resulting format 6 collection, including a valid service date for
Scheduled. Preserve status or its absence. Commit one repair plus operational
metadata. Preserve the parent, every other record and household generation.
No parent fields, sibling repairs or raw backup are uploaded.

**How the flow ends.** On rejection keep existing data and require a fresh
preview for stale state. On a lost response check the receipt and current
revision before retrying. On success read back the repair, verify its ID,
parent and fields, then open the item on the original screen visit. Order
the timeline by event date. See the [release cases](backend-roadmap.md#individual-repair-acceptance-cases).

## Session expiry and account changes

```mermaid
stateDiagram-v2
  [*] --> Locked: New document
  Locked --> Choosing: Owner starts sign-in in isolated profile
  Choosing --> Locked: Cancel or reject account
  Choosing --> Setup: Eligible new identity
  Setup --> Locked: Exit, timeout or failed promotion
  Setup --> Active: Verified activation and new credentials
  Choosing --> Active: Confirmed returning owner and active epoch
  Active --> Recheck: Sensitive action
  Recheck --> Active: Same UID and fresh action proof
  Recheck --> Locked: Changed UID or failed check
  Active --> Editing: Open form
  Editing --> Active: Save or discard
  Editing --> Suspended: Timeout or lost verification
  Active --> Suspended: Inactive or offline
  Suspended --> Review: Verify owner, epoch and tab
  Review --> Editing: Reconcile retained draft
  Review --> Active: Refresh view
  Suspended --> Locked: Identity changed, erase state
  Editing --> Pending: Sign out and wipe
  Active --> Pending: Sign out and wipe
  Suspended --> Pending: Sign out and wipe
  Recheck --> Pending: Sign out and wipe
  Pending --> Pending: Offline or unconfirmed
  Pending --> Locked: Revocation confirmed
```

Warn five minutes before the 30-minute idle or eight-hour absolute
deadline. Background traffic cannot extend the session. Never redirect
a dirty form automatically. Blocked reauthentication leaves it locked
while the page survives. Invalidate other tabs without broadcasting
record values. A changed lock marker discards the old view. Recheck on
history restore. [Pending sign-out](backend-plan.md#shared-devices-and-pending-sign-out)
allows only scoped cleanup of that session. Reload loses the access proof
and cannot confirm remote revocation. Distinguish other devices explicitly.
For [shared devices](backend-plan.md#shared-devices-and-pending-sign-out),
MendMap sign-out leaves Google sign-in independent. Never unlock silently.
Show the account again for sensitive actions. Canceling a challenge never
executes the action. A chooser cannot verify who is using a shared profile.

## Deletion and recovery

This sequence begins with [explicit owner confirmation](backend-plan.md#owner-requested-deletion).
The Firebase user normally exists when the request arrives. A separate
[reconciliation sequence](#external-identity-reconciliation) handles
unexpected absence without a pending owner job.

```mermaid
sequenceDiagram
  participant B as Browser
  participant G as Gateway
  participant R as Registry
  participant P as Cleanup process
  participant F as Firebase
  participant H as Household
  B->>B: Generate and show private code before dispatch
  B->>G: Fresh proof, confirmation and code digest
  G->>R: Block access, retire epoch and persist job
  R-->>G: Bindings revoked, job and target epoch
  G->>H: Immediately seal by job ID and target epoch
  alt Seal transaction runs
    opt Already authorized write committed first
      H->>H: Include that change in the purge
    end
    H->>H: Persist seal and invalidate grants under lock
    H->>H: Reject all later writes and replays
    H-->>G: Seal acknowledgement if delivered
    G->>R: Record seal only if confirmed
  else Unavailable or timeout
    G->>R: Leave job blocked for retry
  end
  G-->>B: Pending if response arrives
  P->>R: Resume job and verify target
  P->>H: Verify or retry seal idempotently
  alt Matching seal confirmed and each step succeeds
    P->>F: Revoke sessions and verify revocation
    P->>H: Purge retired lifetime and retain marker
    H-->>P: Active records and receipts confirmed gone
    P->>F: Remove only the MendMap Firebase user
    P->>F: Verify absence in the original project
    P->>R: Complete only after all checks pass
  else Unverified or interrupted
    P->>R: Stay blocked and pending for retry
  end
  B->>G: Status POST with code only, no cookie
  G->>R: Rate-limited digest lookup within seven days
  R-->>G: Coarse status or unavailable
  G-->>B: Private no-store result without identity
```

The cleanup process represents authorized work, either staffed or
separately approved automation. The [write cutoff](backend-plan.md#deletion-write-cutoff)
is the household seal commit. Registry denial alone cannot retract an
earlier authorization. On a lost seal or acknowledgement, retry with the
same job and retired epoch. Never touch a new lifetime. Recheck access
before sending results. Cover checks with a primary and backup every 12 hours or
sooner for deadlines. Escalate unresolved work at 24 hours. Code expiry
does not stop cleanup. Active purge and provider copy expiry are separate.
The Google account and independent downloads remain under user control.
If the UID disappears during cleanup, verify the original identity is
absent and continue the same job. Stop on a conflicting account lifetime.

## External identity reconciliation

No public endpoint initiates [this procedure](backend-plan.md#external-identity-reconciliation).
A missing identity starts a review. A verified owner request already in
progress takes precedence.

```mermaid
sequenceDiagram
  participant P as Restricted operations
  participant R as Registry
  participant F as Firebase
  participant H as Household
  P->>R: Check original binding, epoch and job
  alt Existing job for this lifetime
    P->>R: Resume only its authorized path
  else No pending job
    P->>F: Look up exact UID in verified project
    alt Present, including disabled
      P->>R: Preserve data and enforce normal access rules
    else Timeout, wrong project or uncertain result
      P->>R: Keep access blocked, preserve and retry
    else Confirmed user not found
      P->>R: Quarantine and invalidate session bindings
      P->>P: Review retention and purge authority
      alt No authorization
        P->>R: Preserve for restricted review
      else Authorized disposition
        P->>F: Repeat authoritative UID lookup
        P->>R: Recheck decision, epoch and jobs under lock
        alt Still absent and exact target unchanged
          P->>R: Record one external job and retire epoch
          P->>H: Seal and verify matching lifetime
          alt Matching seal confirmed
            P->>H: Purge and verify, retain marker
            P->>R: Complete after verification
          else Seal missing or unconfirmed
            P->>R: Remain blocked and retry the same job
          end
        else Conflict or failed check
          P->>R: Stop and escalate without purge
        end
      end
    end
  end
```

The final registry check and job creation share one transaction. A missing
seal acknowledgement leaves the job blocked for retry. No external job
issues an owner code, removes a Firebase identity or links by email.

## Outage and rollback

```mermaid
flowchart TD
  A["Incident detected"] --> B["Stop affected writes and enrollment"]
  B --> C{"What failed?"}
  C -->|Quota or gateway| D["Preserve data and verify recovery"]
  C -->|Registry storage| Q["Pause admissions and protect deletion space"]
  Q --> D
  C -->|Firebase checks| M["Lock private views and retry verification"]
  C -->|Registry unavailable| N["Freeze dependent calls and preserve jobs"]
  C -->|Registry integrity| O["Quarantine and verify independent journal"]
  C -->|Release| E["Use compatible cloud fallback"]
  C -->|Household integrity| F["Isolate and verify ownership"]
  F --> G{"Deletion history trustworthy?"}
  O --> G
  G -->|No| H["Block restore and use private export"]
  G -->|Yes| I["Reviewed recovery with fresh epochs or generations"]
  D --> J["Verify object and account budgets, seals and access"]
  M --> J
  N --> J
  E --> J
  I --> J
  J --> K{"Fictional smoke tests pass?"}
  K -->|No| B
  K -->|Yes| L["Owner authorizes reopening"]
```

While offline use only a pre-saved viewer and private backup. Never
initialize an unavailable registry. [Registry recovery](backend-plan.md#disaster-recovery)
requires a complete independent journal and validated ownership at $0.
Restore only an eligible affected household after independent review.
Invalidate old sessions and retry proofs, reconcile deletion markers
and verify unrelated owners remain unchanged. Never restore a deleted
household or roll back a database merely to undo a release. A compromised
identity or suspected exposure also requires the
[incident procedure](backend-plan.md#incident-response-and-maintenance).
Provider loss can leave only the owner's last export. Record that gap
instead of promising recovery of later edits.
