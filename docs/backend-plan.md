# MendMap backend and account plan

**December 13, 2026 · Proposal for review only.** The [approved MVP](plan.md#approved-implementation-plan)
and [current storage model](architecture.md#storage-and-compatibility) remain
in force. This proposal does not authorize implementation, account creation,
data transfer, publication, a push, spending or remote automation.

**December 19, 2026 · Browser baseline `46ff175`.** Plan for
[format 6](#format-6-compatibility), dashboard repair actions, recurring
tasks and completion corrections. Start with [M0](backend-roadmap.md#m0).
Provider observations retain their original dates and need rechecking.
No backend milestone is complete.

**December 18, 2026 revision.** Start with the
[milestones, dependencies and acceptance criteria](backend-roadmap.md).
Follow a request through the [architecture and sequence diagrams](backend-architecture.md)
or compare the proposal with the [current browser implementation](architecture.md).
The [review gates](backend-roadmap.md#review-gates) cover the December 14
and 18 findings. The newer decisions specify the target file format,
activation order, deletion cutoff, registry budget and shared-device
limits. The [capacity estimate](#daily-activity-estimates) now counts
the final access check. [Owner-requested deletion](#owner-requested-deletion)
and [external reconciliation](#external-identity-reconciliation) have
separate triggers. Provider observations retain their dates. All checks
remain open until supported by evidence.

**December 14 scope decision.** The first backend release must let an
owner [recover one missing repair](#recover-one-missing-repair) for an
existing item, alongside missing-item recovery and full replacement.
This decision sets release scope only. Implementation remains pending.

## Decision

Use **Cloudflare Pages Free** for the public React app, **Firebase
Authentication on Spark** for Google sign-in and **Cloudflare Workers Free
with SQLite-backed Durable Objects** for storage. Give each signed-in user
one private household automatically. MendMap operates the services. Users
need a Google account and never configure a database, enter a key or pay
for storage. Preserve the original browser data and plan a
[time-limited export window](#legacy-site-exit) on the existing Site.

The test that matters is a broken appliance after a quiet month. On a
different phone, sign in, find the item, read the saved support number,
model and relevant part terms, then log the call. The first phone can be
gone. During a complete outage, recovery depends on a private export and
a [standalone viewer](#independent-access-and-lost-accounts) saved in advance.

**Budget rule.** Target $0 in recurring infrastructure and setup fees,
including the public address. Use free plans without a billing account,
card, expiring credits, paid add-ons or automatic upgrades. Count developer
and support time separately. Block launch if any required feature needs
payment. Free capacity can run out and provider terms can change. Offer
a limited public service with a tested recovery path and published limits.
There is no guaranteed uptime, unlimited growth or permanent price.

**Decision after security review.** Keep the proposed providers. After
separate implementation approval, prove the [free sign-in and storage
path](#first-feasibility-check) with fictional records before building
the full backend. No real households until the release gates pass.

| Planning milestone | Registered households | Daily active owners | Monthly active owners |
| --- | ---: | ---: | --- |
| Initial operating target after the 25 and 250 owner pilots | 1,000 | 250 for capacity testing | Measure during the pilot |
| Conditional growth target | 10,000 | Stress-test 1,000 before expansion | 3,000–5,000 hypothetical |

Both targets assume $0 per month and $0 per year in infrastructure fees.
Use the [capacity estimates](#free-capacity-and-operations) to size tests.
Only measured headroom can justify the [next registration cap](#rollout-by-registered-households).
The timeouts, retention periods and operating thresholds below are proposed
defaults for review. No hosted capacity or security controls have been tested.

[Access controls](#production-access-and-deployment) ·
[Authentication](#authentication-and-sessions) ·
[Data and retries](#data-and-consistency-contract) ·
[Migration](#move-existing-households-without-losing-the-original) ·
[Privacy and recovery](#privacy-deletion-and-recovery) ·
[Spending controls](#spending-controls-and-quota-response) ·
[Release gates](#delivery-and-release-gates)

## Why this combination

| Option | Fit for MendMap | Decision |
| --- | --- | --- |
| Cloudflare Pages, private Durable Objects and Firebase Spark | A separate transactional store for each owner fits the existing small household. Google sign-in avoids running password resets or an email service. The main risks are integrating two providers and staying within compute limits. | First choice. Prove sign-in on phones, revocation, maximum-size writes and recovery before admitting real households. |
| ChatGPT Sites, Sign in with ChatGPT and built-in D1 | Keeps the current address. A server-backed Site can use the trusted Site-specific identity and scope every database operation to that ID. OpenAI lists paid creator plans and meters hosting separately. Editors can inspect live data. [Sites availability and limits](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) | Reconsider if the budget becomes zero **additional** cost and hosting charges can be ruled out for this account. D1's [2,000,000-byte row limit](https://developers.cloudflare.com/d1/platform/limits/) requires splitting a full 2 MiB collection across rows in one transaction. |
| Cloudflare Pages and Supabase Free | Auth, Postgres and server functions are a good fit for future sharing. [Free projects pause after a week of inactivity](https://supabase.com/pricing). The plan includes 500 MB per database and 5 GB of egress. [Default email delivery](https://supabase.com/docs/guides/auth/auth-smtp) is limited to project team addresses. | Runner-up if a project pause is acceptable. Use social login, verified user IDs, owner-only row-level security on every table and an atomic validated write path. Budget for [independent exports](https://supabase.com/docs/guides/platform/backups). |
| Firebase Spark with Firestore alone | One vendor. [Firestore](https://firebase.google.com/docs/firestore/quotas) allows 1 GiB free storage and 1 MiB per document. A full household needs multiple documents. [Cloud Functions access](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) needs Blaze billing. | Keep Spark for identity. Splitting restores and reproducing the TypeScript validation rules in database rules adds risk. |
| Appwrite Cloud Free | Combines auth and storage. Its [pause policy](https://appwrite.io/changelog/entry/2026-02-20-1) can make a project unavailable after seven days without development activity until the operator resumes it. | Poor fit for infrequent repair calls. Avoid artificial keep-alive traffic. |

These are project-level inactivity policies. One household going quiet does
not pause an otherwise active project. Recheck terms before choosing a host.
No self-hosted server, purchased domain, paid mail, SMS, AI API or personal
cloud-drive connector is needed for the proposed release.

## What people experience

1. Anyone can open the public home page, privacy notice, fictional demo or
   proposed read-only backup viewer. Load sign-in code only on request.
   The demo runs entirely in memory, even if the visitor has a session.
2. Explain who stores what before sign-in. Show the selected account and
   ask the person to start a private household or bring an existing backup.
   Record the notice version and acceptance time on activation. Create
   exactly one household even when two tabs start together.
3. Open the dashboard after interactive sign-in on each new page load,
   including reloads. Hash navigation stays within the page. Manual Add needs
   only a name. Keep contacts first, scoped terms together, whole-item
   dates inclusive in local time, and event and service dates distinct.
   Preserve manual entry, archive, search, repair history and request drafts.
   Keep dashboard repair actions and [maintenance](#maintenance-and-repair-actions).
   On a second phone, mark a task done and correct its date. Refresh the
   first phone and verify the reminder and history without an extra repair.
4. Show saving, saved, conflict, offline and uncertain results distinctly.
   Display success only after durable commit. Refresh on focus, reconnect
   and explicit in-page refresh. Show the last successful read. Keep the
   draft during same-page retries. Warn before leaving unsaved work.
5. Provide account controls for export, active sessions, individual session
   revocation, sign-out everywhere and deletion. Explain that people sharing
   a login see the same household.
   No invitations, shared roles, public record links, background offline
   queue or automatic merge in this release.

## System and trust boundaries

| Component | Responsibility |
| --- | --- |
| Public HTTPS address on `pages.dev` | Serve Vite's static output, hash routes and local PDF/OCR assets. Route only `/api/*` through Pages Functions. Keep API errors out of the SPA fallback. |
| Firebase Authentication | Authenticate Google accounts using the standard [web flow](https://firebase.google.com/docs/auth/web/google-signin). Firebase holds the login profile. Never send item, maintenance or repair fields to Firebase. |
| Same-origin Pages Functions | Verify identity, session, origin, intent and request limits. Derive the household from the verified principal. Forward only allowed operations through a private binding. |
| Separate, unexposed Worker | Host one SQLite-backed Durable Object per user. This is a private server component with durable storage and serialized transactions. Perform all collection validation and writes here. Disable public Worker routes, preview URLs and direct database access. [Pages binding requirements](https://developers.cloudflare.com/pages/functions/bindings/#durable-objects) |
| Browser | Keep records, drafts and access proof in memory. A protected cookie alone cannot open a household. Allow only a nonsecret lock marker for cross-tab invalidation. Keep household values out of persistent storage, URLs, titles and diagnostics. Keep opaque hash IDs local to navigation. |

Use a second private object as a small account registry. It enforces the
admission cap, holds session bindings and tracks account activation,
suspension and deletion. Keep household fields out of it. Authenticate
before allocating storage. During the pilot check eligibility before
issuing access. An identity created at Firebase alone grants no access.
Clean up unused signups under a disclosed retention rule. Fail closed on
registry errors.

Keep [App.tsx](../src/App.tsx) responsible for the active household, session
changes and screen visits. Keep forms in charge of drafts. Evolve
[repository.ts](../src/repository.ts) into an asynchronous boundary with
remote, memory-demo and legacy read/export paths. Reuse [collection.ts](../src/collection.ts),
[items.ts](../src/items.ts), [repairs.ts](../src/repairs.ts) and
[money.ts](../src/money.ts) in the trusted runtime. Isolate any DOM
dependencies and run identical fixtures on both sides.

### Production access and deployment

- Keep development, preview and production in separate Firebase projects,
  Worker namespaces and secret sets. Disable [public preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
  by default. Where a free access restriction is verified, allow private
  previews with fictional data only. Check old preview addresses as well.
  Never make production bindings, credentials or authorized sign-in domains
  available to preview builds or pull requests. Allow only the approved
  production hostname to serve the production API.
- Inspect the built [Pages routing rules](https://developers.cloudflare.com/pages/functions/routing/).
  Explicitly include the API and exclude public assets. Set Pages to fail
  closed on Function quota exhaustion. Never serve a static response as
  an authenticated result. Treat HTML, an unexpected content type or a
  malformed response as an error even on HTTP success. Verify whether the
  static viewer remains reachable during each failure mode.
- Apply security headers to the static app and separately to Function
  responses, including redirects and errors. [Pages static headers](https://developers.cloudflare.com/pages/configuration/headers/)
  do not cover Functions. Test cache isolation with two accounts through
  the deployed CDN. Never cache private responses or serve them offline.
- Use a dedicated runtime identity with only the Firebase permissions
  required for session issuance, lookup and revocation. Separate identity
  deletion and recovery privileges. Deny deployment and billing rights to
  runtime identities. Prefer [short-lived credentials](https://docs.cloud.google.com/iam/docs/best-practices-for-managing-service-account-keys).
  If a key is unavoidable, restrict it to the relevant runtime secret
  store. Record its owner and expiry, rotate at least every 90 days, test
  the replacement and disable the old key. Revoke exposed keys immediately.
- Require individual MFA-protected operator accounts. The release owner
  grants time-limited emergency access only for a documented incident or
  recovery. Require a second authorized reviewer for production data
  recovery, record actor, reason, action, result and expiry, remove access
  after use and review the record within one business day. Keep support
  staff out of production data. Test loss of the primary operator's login.

### Authentication and sessions

- Enable only Google sign-in for the production Firebase project. Use
  minimal identity scopes and exact authorized domains. Separate local,
  preview and production identities and storage. Require MFA for project
  operators and recommend two-step verification on visitors' Google accounts.
  Google handles account recovery. Never transfer a household by matching
  email or through a support request alone.
- Start from an explicit sign-in action in a [private browser context](#shared-devices-and-pending-sign-out).
  Use [in-memory Firebase persistence](https://firebase.google.com/docs/auth/web/auth-state-persistence).
  Prefer a user-initiated popup. Allow a [mobile redirect](https://firebase.google.com/docs/auth/web/redirect-best-practices)
  only on a clean page after proving it works with third-party storage
  blocked on the free domain. If sign-in helpers need a same-origin proxy,
  review that narrow route separately, strip MendMap credentials from
  forwarded requests and count its traffic. That would require an explicit
  exception to the API-only route plan before use. Keep tokens out of hashes
  and logs.
- Present a fresh ID token over HTTPS with a single-use sign-in challenge.
  Check the destination account before exchange. Use a supported verifier
  for signature, key rotation, issuer, audience,
  expiry, subject, verified email, Google provider and authentication within
  five minutes. Reject disabled and revoked identities. Never trust a
  decoded token alone. [Firebase verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- For an eligible active account only, issue a
  [Firebase session cookie](https://firebase.google.com/docs/auth/admin/manage-cookies)
  with an eight-hour absolute lifetime, `__Host-` prefix, `Secure`,
  `HttpOnly`, `SameSite=Lax`, path `/` and no Domain. Clear client auth
  state after exchange. Verify the session and check revocation on every
  protected request. Fail closed if verification is unavailable. Prove
  server SDK or REST compatibility, latency and least-privilege credentials
  on the Free runtime before committing to this design. Include the
  [additional revocation request](https://firebase.google.com/docs/auth/admin/manage-cookies)
  in latency, availability and Firebase quota tests.
- For active sessions bind the cookie digest, account epoch and digest
  of a fresh random page proof in the registry. Require both credentials
  for private account and record
  access. Revoke-only cleanup and deletion status have narrowly scoped
  checks described below. Issue the proof only at interactive exchange, hold it in page
  memory and send it in a separate redacted header. Never mint a proof
  from a cookie. A reload, new tab or restart begins locked. Rotate the
  shared cookie on login and lock superseded tabs. Sign-out everywhere
  clears all bindings and [revokes Firebase sessions](https://firebase.google.com/docs/auth/admin/manage-sessions).
  Require a fresh interactive same-owner check for each replacement,
  recovery of an item or repair, remote revocation and deletion. Verify
  Firebase `auth_time` within five minutes at execution and at grant
  issuance when the action uses a grant. Bind retries to the same action.
  A token refresh cannot reset it. Rotate the session, page proof and CSRF
  token after sign-in or reauthentication. Reject reused exchange proofs.
- Enforce a [30-minute inactivity timeout](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
  in the registry within the eight-hour lifetime. Background refreshes
  cannot extend it. Show active sessions with coarse device labels, start
  time, last activity and a current-device marker. No fingerprinting or
  stored IP addresses. Revoke a selected session on its next request.
  Count activity updates in the write budget.
- Warn five minutes before either deadline. Offer an explicit extension
  within the absolute limit. Lock private views at expiry. Preserve unsaved
  item, maintenance and repair drafts and the reviewed backup in memory only while the
  page survives. Never navigate a dirty page automatically. If a popup is
  blocked, offer a user-initiated retry in this page. Before leaving,
  warn that drafts will be lost. On reauthentication require the same UID
  and epoch, fresh proof and revision check before resuming. Re-preview
  conflicts and require confirmation. A changed identity clears the draft.

### First activation and session promotion

1. Verify the Firebase identity and check the registry before choosing a
   path. An active owner uses the existing epoch. An explicitly eligible
   new identity gets a random, single-use **setup session** in page memory
   with separate CSRF protection and a five-minute maximum lifetime.
   Bind its digest to project, UID, login challenge and ID-token digest.
   No active cookie, page proof, household access or epoch binding yet.
   Deny suspended, deleting or ambiguous accounts. Never initialize on
   a failed lookup. Keep the ID token in memory only until exchange or exit.
2. Permit only setup status, acceptance and exit. Verify the same live
   identity, token, revocation, setup proof, origin, CSRF, current notice
   and eligibility on acceptance. In one registry transaction reserve
   one admission slot and one candidate epoch per UID with an activation
   ID. Record notice version and time. Initialize and verify the household
   once under that ID. Concurrent requests join the same reservation.
3. Recheck the reservation, identity, freshness, quota and eligibility.
   Atomically mark the verified epoch active and invalidate all setup
   grants for that UID. Only then finish the one-time ID-token exchange,
   issue new credentials and bind them to the still-active epoch. Rotate
   proofs on this [privilege change](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
   Never authorize an active call with a setup credential.
4. On timeout, expiry or lost reply, lock and require fresh sign-in.
   Resume only the same UID's pending activation under its original ID,
   or open the verified active account. Never reuse a consumed exchange,
   create a second home or reclaim a slot until reconciliation proves it
   safe. Recheck abandoned setup records before seven-day cleanup.

### Shared devices and pending sign-out

The first release assumes only the owner controls the Google session and
browser profile. On a shared computer require a separate user profile or
a fresh private window with no other Google session. Explain this before
login. When a shared, already signed-in profile is reported, keep the
private flow locked and offer isolated-window instructions or the demo.
A website cannot reliably detect who controls a browser profile.

- Disable automatic sign-in, silent re-entry and remembered-account hints.
  Request [Google account selection](https://developers.google.com/identity/openid-connect/openid-connect)
  on each sign-in and sensitive reauthentication. Display the selected
  account for explicit confirmation before exchange. Bind sensitive
  confirmations to one challenge, UID, epoch, action and reviewed input.
  Cancellation, wrong account or expired proof denies the action. Discard
  private drafts on identity change. Recheck the destination before retry.
- A chooser and a recent Firebase sign-in can both reuse an existing Google
  session without a password prompt. Neither establishes physical presence.
  If shared-profile access is required, block that use until a separately
  reviewed, free independent verification method is proven. Do not add
  paid SMS or assume a forced password challenge. Warn users to close all
  private windows and secure downloaded backups when finished.

1. On sign-out, immediately cover private views, discard drafts, records,
   previews and page credentials, cancel work and suppress late replies.
   Invalidate sibling tabs via a nonsecret browser lock generation and
   broadcast only invalidation. Check the generation before rendering,
   submitting or accepting results. Hide before suspension and history
   caching. Require fresh online checks on return. A missing, changed or
   unreadable marker locks the page. If reliable coordination is unavailable,
   require interactive re-entry on resume and block launch on platforms
   where stale tabs can reopen. Store no identity or unlock secret there.
2. Show **Locked on this device · sign-out pending** until the server
   confirms. JavaScript cannot clear an [HttpOnly cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie#httponly).
   Retry online through a revoke-only route with exact origin, fresh
   challenge bound to that cookie and CSRF checks. It may invalidate only
   the matching binding and expire its cookie. Never read records or issue
   access there. Bind retries to the original session, never replay one
   against a new login. Serialize logout and login to avoid late cookie
   changes. After restart, offer explicit cleanup of the remaining cookie
   before a new exchange. Keep failed cleanup visible. A lost response
   requires confirmation of revocation or verified expiry.
3. Distinguish local lock, confirmed current-session revocation and confirmed
   sign-out everywhere. For the latter, require fresh same-owner proof and
   confirmation of both registry and Firebase revocation. If offline,
   explain other sessions can remain active and offer session management
   after reauthentication. On a shared device also sign out of Google or
   use a private browser profile. MendMap cannot end Google sign-in.
   Check uncertain saves again after login. Sign-out never implies rollback.

### Authorization and abuse prevention

| Caller | Allowed | Denied |
| --- | --- | --- |
| Signed out | Static content, demo, local file viewing, login | Every household operation, including existence checks |
| Holder of a deletion code | Check one job's coarse status only, without a session | Account lookup, records, changes and other jobs |
| Setup session before activation | Setup status, acceptance and exit only | All active APIs, including household discovery, export, grants and deletion |
| Active owner | Read, edit, archive, export, verify, recover a missing item or repair, explicitly replace own household, manage sessions and delete own account | All other households, changing ownership, arbitrary database operations |
| Support or site editor | Redacted operational information through approved tools | No application endpoint for browsing households or impersonating users |

Derive the private object name from the environment, Firebase project and
verified UID. Never route by email, item ID, client-provided owner, URL
parameter or backup metadata. Check the owner again inside the object.
Reject missing sessions with 401 and inaccessible records with a generic
404. Restrict privileged provider consoles separately. Infrastructure
administrators retain potential access. Do not claim end-to-end encryption.
[OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

Require exact Origin, an anti-CSRF token bound to the session or pre-login
challenge, JSON and a custom header on mutations, including login and
logout. Never mutate via GET. Disable cross-origin API access. Use
`Cache-Control: private, no-store`, strict content security policy tested
with Google sign-in and local reader workers, no framing, no referrer
leakage, parameterized SQL and plain-text rendering of saved values.
[CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

Limit requests before expensive work. Start with 10 login attempts per
10 minutes per short-lived network identifier, 60 reads and 20 writes per
minute per owner and 3 replacements per hour. Tune using fictional traffic
and shared-network tests. Return 429 with retry guidance. Bound body bytes
while streaming and reject unexpected content types. Store privileged
credentials only as runtime secrets. Rotate on exposure. Never include
them in Vite variables, source, builds, previews or logs.

Apply anonymous limits to session bootstrap, signup and failed requests
before Firebase or household access. Start with 30 requests per minute
per short-lived keyed network identifier. Retain only counters for the
limit window. Reject invalid methods, hosts, origins and oversized bodies
early. Test shared networks and an accessible retry path. For suspicious
signups use a bot challenge only after verifying free access, privacy and
keyboard support. Otherwise pause public signup and use the invitation
list. Keep the demo and local viewer usable without a challenge.

Treat saved and imported links as untrusted. Preserve legacy text for
editing and export. Disable opening malformed URLs, embedded credentials
and non-HTTP(S) schemes. Show the parsed hostname before navigation,
warn on plain HTTP, require confirmation for unfamiliar destinations and
isolate the new tab from its opener. Never fetch, preview or check links
on the server. Test deceptive labels and ensure notes render as text.

## Data and consistency contract

Store one validated format 6 household in a SQLite row inside its private
object. Store canonical UTF-8 JSON, byte count, integrity digest, revision,
random household generation and server update time. Keep owner, consent,
session digests and a bounded retry ledger separate from exported JSON.
The [SQLite-backed object limit](https://developers.cloudflare.com/durable-objects/platform/limits/)
is 8 MB per row. Benchmark the full 2 MiB case. This simple layout keeps
linked records and restore atomic. Revisit it if write volume, collection
size or sharing requirements grow.

| Operation | Request and invariant |
| --- | --- |
| Read or refresh | Return one validated collection and revision. A lightweight revision check can skip an unchanged body. A failed read never creates an empty household. |
| Add, edit, archive or log a repair | Send just the intended change, operation ID, household generation and original record fingerprint for edits. Generate new record IDs on the server. Check the parent belongs to this household and disallow silent repair reassignment. |
| Change a task | Bind the original item fingerprint and intended action to the parent ID. Issue new task IDs on the server. Retain nested arrays on ordinary item edits. |
| Mark done | Send the task ID, completion day and notes. Append once and update the due date together. Return the new completion ID. |
| Correct or delete a completion | Send the completion ID, intended correction or explicit deletion and reviewed reminder choice. Recompute allowed dates before committing. |
| Verify or preview | Read the latest revision. Decode and compare the chosen file locally. Show additions, changes, removals and unchanged records. No upload or write during preview. |
| Recover one missing item | After confirmation, submit only the selected item, all of its linked repairs, reviewed revision, generation, digest and operation ID. Validate and commit the additions together. Leave newer records untouched. |
| Recover one missing repair | After confirmation, submit one repair with its original ID and item ID, reviewed revision, generation, digest and operation authorization. Append to the existing item’s timeline without changing the item or other repairs. |
| Confirm replacement | Submit the normalized collection, reviewed revision, generation, digest and unique operation ID after explicit confirmation. Check all again. Reject any intervening change. An empty replacement must warn that it clears all records. |
| Export | Generate readable format 6 JSON from a fresh validated read. Include archives, IDs, optional repair status, schedules and completion history. Exclude identity, session, revision and operational metadata. Label downloads as unencrypted. |

After the gateway checks the active session and registry, pass the verified
principal and account epoch through the private binding. Within one
[storage transaction](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/),
check the owner and active epoch, reject a [sealed household](#deletion-write-cutoff)
and apply the replay rules below. For a live change, check the generation,
read the latest state, check the original or preview, apply the change,
validate the result, advance the revision and commit the retry receipt.
Keep the transaction synchronous. Perform network calls outside it.
An unrelated edit survives. A same-record conflict returns 409 and offers
review without overwriting either version. Rotate the generation after
replacement to reject stale drafts, including creates against reused IDs.

### Maintenance and repair actions

Use [item rules](../src/items.ts), [repair rules](../src/repairs.ts) and
the [maintenance write contract](backend-architecture.md#maintenance-writes).
Every maintenance operation checks the entire original item, including
its nested arrays. Reject stale forms and IDs outside that parent. Never
reuse a task ID still referenced by its history. Preserve IDs on import.

- **Repair dashboard.** Open the exact repair by ID. Reschedule requires
  today or later and sets Scheduled. Mark completed sets Completed and
  permits outcome and actual cost changes. Preserve the event date,
  parent and other fields. Keep spending totals separate by currency.
- **Schedules.** Order active reminders by due date. Hide paused tasks
  and archived parents on the dashboard. Resume with the saved date.
  Reschedule to today or later. Confirm removal and retain history.
  Reminders appear in the app. No background service is required.
- **Mark done.** Default to the local day. Snapshot the task name. Advance
  by calendar months from completion, clamping to the last day of a shorter
  month. An entry older than the latest for this task leaves its due date
  intact. Reject an unrepresentable next date before writing either change.
- **Correct history.** Edit only the date and notes. Require explicit
  deletion. Default to the saved due date, including manual changes.
  Offer a calculated alternative only if the latest day for the task
  changes. Ties and notes-only edits keep the reminder. On deleting the
  only completion of a live task, review its date or supply another valid
  due date. Keep paused state. Never recreate a removed task or link it by
  name. No maintenance action changes coverage, repairs or spending.

Reject future completion dates on entry or edit. At M2A specify how to
validate the acting device's local day near midnight and on delayed
requests. Keep calendar dates independent of UTC instants and exclude
clock metadata from exports. Validate imported dates independently of
the reader's current day.

### Uncertain saves and duplicate prevention

Use one unresolved household write at a time across devices. This applies
to creates, edits, archive, maintenance actions, both recovery actions and replacement. Reads,
session revocation and account deletion remain independent. Every grant,
commit and replay must pass the local seal and epoch checks first.

1. **Reserve.** After confirmation, request a grant with a stable random
   request ID and the last observed household operation counter. Use that
   ID as the operation ID. Authenticate every attempt. Reserve registry
   quota separately, keyed by the same request and charged for actual
   retries. Under the household lock, first return the existing state for
   an exact known request. For a new request check
   owner, epoch, generation, action, normalized digest and original fingerprint
   or preview revision where applicable. Require the current counter and
   no pending write. Advance the counter and durably record **pending**
   before returning a signed grant bound to those fields and a server
   deadline of five minutes. Reserve room for its outcome first. Deny new
   writes if full. A pending retry keeps the same grant deadline.
   A stale counter fences out late duplicate reservations even after cleanup.
2. **Submit.** Recheck identity, epoch, permission, freshness where required
   and budget. Under the household lock, match the grant and input. Return
   a retained **committed** result for an exact replay before testing the
   old generation. Only a matching live pending operation may change data.
   Check the server clock, current generation, original or preview and
   validate the result. Commit the change, revision and minimal outcome
   atomically. A definitive validation failure or conflict closes that
   pending operation as **rejected**. Mismatched or unauthorized requests
   cannot change its state. A transient failure leaves it unresolved.
3. **Resolve.** Before another attempt, query owner-only status by ID or
   fetch the latest counter, pending operation and recent outcomes on
   re-entry. Read current records too. Serialize status, cancellation,
   expiry and commit in the same object. Before dispatch, cancel locally.
   If reservation may have started, confirm cancellation server-side.
   Use a CSRF-protected POST for resolution that may close a grant.
   Close a still-pending operation as rejected on cancellation or **expired**
   at deadline, including during resolution. No GET changes state.
   A late submit then cannot commit.
   An earlier commit wins the race. A browser abort proves nothing.
4. **Resume safely.** Show “Save unconfirmed” on timeout. With a pending
   grant, retry only the identical request and ID while valid or await
   closure. Keep terminal receipts for 24 hours from closure, never evict
   early and never extend a grant. A receipt lookup cannot authorize a
   write. If evidence is missing, expired from history or unavailable,
   show **unknown**. Block resubmission until authoritative state proves
   the old request cannot commit, including fencing any in-flight reserve
   by advancing the counter under lock. Review possible matches and obtain
   a deliberate new decision before a new ID. Never infer success or
   failure from a name or absence. If authority is lost, freeze writes.
   Invalidate prior grants and rotate generation on disaster recovery.
   Ignore UI effects for stale accounts, households and screen visits.

### Recover one missing item

Preserve the [current recovery workflow](../README.md#recover-one-missing-item)
and [ID collision checks](../src/repository.ts). From a validated file
preview, offer **Recover this item** only for a missing item. Show the
destination account, archive status, task and completion counts, and linked repair count. Recheck the
source selection and collect the complete group before **Confirm recovery**.
The server validates what it receives. It cannot inspect omitted parts
of a private local file. Never transmit unrelated backup contents.

Require the same reviewed destination revision and generation. Reject
any item or repair ID collision across both arrays, a wrong parent,
incomplete submitted group, changed preview or exceeded limit. Keep
original IDs, archive state, warranty order, schedules and history. Never silently drop a
repair or overwrite an existing item. Apply the
same retry and cancellation rules as full replacement. Read back and
compare the group, then open the recovered item. Verification stays
read-only. Test the legacy snapshot route separately.

### Recover one missing repair

Follow the [local repair recovery workflow](../README.md#recover-one-missing-repair)
and the [individual recovery sequence](backend-architecture.md#recover-one-missing-repair).
This is a distinct operation from logging a new repair, which creates a
new ID. Both recovery paths keep format 6 and use the existing write budget.

1. Validate the whole backup (formats 2 through 6) on the device. In the
   restore preview, offer **Recover this repair** for an **Added** repair
   only when its original `itemId` identifies an existing item in the
   destination. Renamed and archived items qualify. Never match by name,
   create a substitute parent or let the owner reassign the repair.
   If the item is missing, direct the owner to review item recovery with
   all linked repairs. If a repair occupies the parent ID, report a conflict.
2. Show the destination account, current item name, ID and archive status,
   repair ID, issue, repair status or **Not recorded**, event and service
   dates, actual cost, currency and ticket reference. Explain that only
   one repair will be added.
   **Cancel** or Escape returns focus to the trigger. Verification and
   the outage viewer remain read-only.
3. Before submission, recheck the selected source, fresh same-owner
   authentication and explicit **Confirm recovery**. Bind the operation
   to the action, account epoch, reviewed generation and revision, and
   normalized repair digest. Send only that repair and request metadata.
   Exclude the file, parent record, other repairs and local history.
4. In one household transaction, apply the [replay rules](#uncertain-saves-and-duplicate-prevention),
   recheck the destination and parent, and require the repair ID to be
   unused across both arrays. Validate the resulting collection before
   committing the repair, incremented revision and receipt together.
   Preserve every field, the household generation, current item and all
   other records. A stale preview requires another review. A rejected
   operation adds nothing and never falls back to replacement.
5. Read back the committed result. Verify the original repair ID, parent
   and saved fields. Open the current item and announce recovery only on
   the originating visit. Order the timeline by event date. Keep archived
   items archived. Reconcile an uncertain response before another attempt.

### Format 6 compatibility

The [documented public release](../README.md#privacy-and-backups) uses
format 3. The [merged browser decoder](../src/collection.ts) at `46ff175`
reads files 2 through 6. Require format 6 across
the gateway, household, viewer and exports. At M0 confirm the actual
release schema. If it changes, reopen compatibility review before M2A.
Keep file, API and database versions independent.

| Source | Validation and destination |
| --- | --- |
| Version 1 browser keys | Read only through the legacy repository and export locally. Never accept raw keys as an upload. |
| Version 2 file | Reject a supplied item serial or repair status. Normalize missing serials using the existing rule. |
| Version 3 file | Accept optional serials. Reject any repair status key. |
| Version 4 file | Preserve optional serials and optional repair status. Reject invalid values and unknown fields. Versions 2 through 4 reject schedules and history. |
| Version 5 file | Preserve optional item schedules. Reject completion history. Never infer work from a due date. |
| Version 6 file | Allow schedules and history independently. Keep historical names and task IDs after removal. |
| Other or malformed input | Reject before mutation. Preserve source, current records and the last good export. |

Validate the declared version first. Normalize to 6 in memory before
comparison, preview, verification, digesting or saving. Preserve omitted
status as absent. Never infer it from a date or outcome. Accept only
`Open`, `Scheduled`, `Completed` or `Cancelled` when present. Scheduled
requires a valid service date. Reject null, empty or unrecognized values.
Include presence and value in fingerprints, conflict checks, both recovery
actions, read-back and export. Use identical canonicalization and the
2 MiB check after normalization on both sides.

Match local dashboard rules. Open needs attention. Scheduled stays upcoming
through the service day and then needs attention. Without status only a
current or future visit is upcoming. Completed and Cancelled stay in history.
Archived parents stay out of both lists. Status never alters warranty dates.
Show status or **Not recorded** in the viewer. Warn before migration that
readers through format 5 cannot open format 6 exports. Keep the original and
require a format 6 capable read-only fallback. Never silently downgrade.

### Shared validation limits

Enforce exact keys, existing identifier rules, unique IDs across the item and repair
arrays, valid repair links, dates, contacts, URLs and supported currencies.
Retain the 2 MiB serialized limit, 2,000 items, 10,000 repairs, 100 warranty
rows per item and 8,192 UTF-16 units per field. Preserve leading zeroes,
ordered scope and term pairs, optional serials and decimal cost strings.
Use integer minor units for calculations. Never store comparison inputs.
Allow bounded request metadata outside the collection limit.

Within each item, `maintenance` and `maintenanceHistory` are optional
nonempty arrays. Omit each after its last row is removed. IDs are unique
separately within each array of that item. Validate historical task IDs
even when no schedule remains. Task names are nonblank single lines.
A task stores `id`, `task`, `due`, `months` (integer 1–119,987), `notes`
and boolean `paused`. A completion stores `id`, `taskId`, `task`, `completed`
and `notes`. Enforce the same field and collection limits as the browser.

## Move existing households without losing the original

1. Keep the [current Site](https://mendmap.boxypaper32.chatgpt.site)
   accessible at its exact origin. A new domain cannot read its storage.
   Publish migration guidance there only with separate approval. Ask users
   to finish edits in other tabs and identify their latest copy.
2. In the original profile use **Household backup** and **Download JSON
   backup**. The [legacy reader](../src/repository.ts) handles version 1
   keys when the collection is absent. [Validate versions 2 through 6](#format-6-compatibility)
   and normalize to 6 at the destination. Never clear the source.
   For blocked or damaged storage use the existing [recovery guidance](../README.md#if-mendmap-cannot-open-your-household).
3. On the new site show the destination account and cloud contents.
   Choose the file, validate and compare locally. For a populated account,
   offer an export first and show removal counts for tasks and completions. Offer
   [item recovery](#recover-one-missing-item) for a missing parent or
   [repair recovery](#recover-one-missing-repair) for an existing one.
   Explain exactly which fields will be uploaded and require explicit
   confirmation of the selected action.
   Cancel, malformed files, stale previews and failed commits preserve
   both originals. No automatic merge, discovery or background transfer.
4. After commit, fetch the saved copy and compare normalized fields, IDs,
   archived items, ordered warranties, schedules, completion history, money, repair status including
   absence and parent links. Repeat on
   a second device. A mismatch stops migration and offers recovery.
   Direct future edits to the cloud copy. Explain that the old site can
   diverge and remains readable by anyone using that browser profile.
5. Never transfer an IndexedDB file handle, backup history, local preference
   or old file permission. Keep local snapshots and automatic file backup
   on the legacy path only. Explain how to disconnect the old writer and
   preserve separate downloads. The cloud release offers manual export,
   local verification, individual item and repair recovery and confirmed replacement.
   To use an old snapshot, download it from the legacy build that holds it
   and choose that file manually. Reconsider automatic copies
   only with account-specific permission and overwrite protection.

### Legacy Site exit

The release owner must verify the existing account's
[Sites hosting terms](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)
and record the exact origin, account tier, dated terms and evidence of
continued $0 hosting through the proposed end date. Name the responsible
owner, recheck date and fallback contact. Record existing subscription
dependencies separately. The new service must run without a ChatGPT
subscription. Recheck before announcements and at each release gate.
Do not renew, upgrade or assume legacy traffic is free.

If continued hosting is verified free, propose a 90-day export window
with the exact dates visible at both origins and a reminder in the last
30 days. Keep the original address and export route reachable. Rehearse
export, verification and recovery with fictional records before any
cutover. A redirect or a copy of the site at a new address cannot unlock
storage at the old origin.

If cost or continuity is uncertain, pause cutover, prioritize export
guidance at the original address while available and document the risk
to returning users. Do not incur a fee, remove the existing Site or
redirect users automatically. Retirement requires separate approval,
advance notice and a reviewed recovery path for remaining users. Never
claim that all local households migrated. No inventory of them exists.

## Privacy, deletion and recovery

- Keep receipts, photos, PDFs, raw OCR, excerpts, unchecked suggestions,
  clipboard messages, search, drafts and calculator inputs on the device.
  Load the existing reader assets from the app origin. Only explicitly
  saved structured fields may leave it. File import and backup viewing
  must make no requests carrying file data. Warn against storing credentials,
  payment data or unrelated personal information in free text.
- Before any real pilot, name the privacy decision owner. Record a dated,
  reviewed region list, provider terms, applicable obligations, transfer
  and retention decisions, evidence of tested rights requests and the
  approved notice version. Recheck on provider or region changes. Block
  real data in unresolved regions. If access cannot be limited to approved
  regions for free, keep the pilot closed. Publish the controller and
  contact, purpose, fields, providers, access, actual storage regions
  and transfers, cookie use,
  retention, export, correction and deletion process. Review provider terms
  and applicable privacy obligations for launch regions. Verify encryption
  in transit and at rest, operator access and provider log retention.
  Make the notice available before sign-in. Explain that Firebase receives
  identity information and Cloudflare processes authenticated requests
  and stores household records. Explain administrator access and the lack
  of end-to-end encryption. Add a contact for privacy and security reports.
  Hold launch in any region where applicable obligations remain unresolved.
- Disable analytics, session replay, body logging and verbose auth logs.
  Inspect application, Pages, Worker, Firebase and build logs independently
  using fictional markers, including rejected requests and errors. Exclude
  cookies, authorization headers, tokens, raw IPs, record identifiers and
  values from application diagnostics. Use generic API paths. Document
  unavoidable provider metadata, access and retention in the notice.
  Block release if private payloads or credentials appear in logs.

### Retention and deletion

| Data | Proposed retention and owner control |
| --- | --- |
| Household and accepted notice | Retain until owner deletion or separately authorized disposition of a verified orphan. Offer correction and export. Never purge inactive owners to reclaim capacity. |
| Unactivated signups | Remove after seven days without activation. Recheck activation under the registry lock first. |
| Sessions and operations | Enforce expiry on access. Grants expire after five minutes. Keep terminal outcomes for 24 hours and the monotonic counter for the household lifetime. Bound cleanup and count its writes. |
| Deletion status | Keep only a code digest and coarse job link for up to seven days after acceptance. Expiry removes status access independently of job and marker retention. |
| Operational records | Keep aggregate health data for 30 days and restricted emergency-access records for 90 days. Set expiry when created. Document any legally required exception separately. |
| Deletion markers | Keep a minimal opaque identifier, account epoch and deletion time outside household rollback for at least 31 days and through the longest verified recoverable copy plus one day. Purge after verifying expiry of those copies. |

### Owner-requested deletion

The trigger is a verified request from the active owner. The Firebase
identity is expected to exist at intake. Do not wait for its deletion.

1. Offer a private export. Explain what survives deletion, including
   Google sign-in, old browser copies and downloads. Before dispatch,
   generate a random 256-bit deletion code on-device with a cryptographic
   generator. Show it once for private safekeeping. Send only its digest
   with fresh same-owner proof and explicit deletion confirmation. The
   owner can check status even if the acceptance response is lost.
2. In one registry transaction deny new access, invalidate session
   bindings, retire the active epoch and persist a job with its unique
   code digest, target epoch and opaque job ID. Keep it outside the
   household and independent of the Firebase user. Report **pending**.
   Immediately request the [household seal](#deletion-write-cutoff).
   Verify the matching seal and revoke and verify Firebase sessions.
   Purge the retired household and receipts, verify that purge, then
   remove the MendMap Firebase identity and verify its absence. Never
   delete the user's Google account. Mark complete only after every
   check passes. Retain the minimal marker through recovery-copy expiry.
   If the identity disappears mid-job, verify absence against the original
   project and UID, document the already completed step and resume the
   same job. Never repeat removal against a different account lifetime.
3. Check status using the code in a same-origin HTTPS POST body without
   cookies. Require JSON, custom header, exact origin, no caching and
   anonymous throttling before lookup. Compare the digest securely.
   Permit only “pending” or “active data removed” and the recovery-copy
   retention policy. Return one generic unavailable result for missing,
   invalid, revoked or expired codes. No names, identifiers, record data,
   account lookup or action authority. Reject after seven days even if
   cleanup lags. Permit operator revocation on exposure. Keep codes and
   digests out of URLs, analytics, logs, browser persistence and exports.
   Loss or expiry never cancels deletion. Direct users to the privacy
   contact without disclosing status by email or treating silence as success.
4. Name a primary and backup operator and record handover and escalation
   contacts before a real pilot. Without separately approved free automation,
   inspect the restricted queue at least every 12 hours including weekends.
   Retry idempotently with bounded backoff, cap attempts per shift and
   schedule the next check by the 24-hour escalation deadline from acceptance.
   Escalate immediately on lost coverage or queue visibility. Keep access
   blocked, document each handoff and pause admissions until coverage returns.

### External identity reconciliation

Use this restricted operations path only when a Firebase identity appears
to have been removed outside the MendMap deletion workflow. Loss of Google
access, inactivity or failed sign-in never authorizes a purge.

1. Block access while identity verification is uncertain. Match the
   registry record to the configured Firebase project, exact UID and
   original account epoch. Check for a pending owner request first.
   Resume an existing job by its ID without creating a second job.
2. Without a job, perform an authorized [Firebase user lookup](https://firebase.google.com/docs/auth/admin/manage-users)
   by UID. Neither a disabled account nor a revoked session establishes
   deletion. A timeout, quota failure, access denial, wrong project or
   provider outage is inconclusive.
   Preserve records and retry safely. If the user exists, stop reconciliation.
   Reopen only after ordinary identity and registry checks succeed.
3. Only a definitive [user-not-found result](https://firebase.google.com/docs/auth/admin/errors)
   for the verified project and UID establishes absence. Quarantine the
   affected account, invalidate local session bindings and record a
   restricted case. Absence alone grants no authority to erase records.
   Require a documented disposition under the approved retention and
   privacy process. Without authorization keep the data isolated.
4. Before destructive work, repeat the authoritative lookup outside
   the registry transaction. Under the registry lock, confirm the same
   epoch, decision and absence of a competing job. If the identity
   reappears or evidence conflicts, stop and escalate. Otherwise, in
   that same transaction record one authorized cleanup job, deny access,
   retire the epoch and apply the [same seal](#deletion-write-cutoff).
   Verify the seal, purge only that lifetime, verify removal and retain
   the marker. No Firebase delete call, owner status code or transfer by
   email belongs to this path. Use the same retry, staffing and escalation
   controls as owner requests. Keep personal values out of diagnostics.

### Deletion write cutoff

The two objects cannot commit together. Registry denial stops new approvals.
**The durable household seal is the cutoff for writes already in flight.**

- Dispatch the seal immediately on intake, independently of Firebase
  cleanup or the operator queue. In the same serialized household
  transaction used for writes, match the job's target epoch, persist a
  sealed marker and invalidate pending grants. Require an active matching
  epoch and unsealed state inside every reserve, submit, replay and restore.
  First initialization requires a live activation reservation for a fresh
  candidate epoch. Never reuse or clear a sealed lifetime during setup.
  A retry of the same seal returns its existing result.
- If a previously authorized transaction commits first, its change is
  included in the purge. If the seal commits first, reject the delayed
  operation without any mutation or disclosure, even with a valid grant.
  Recheck registry access before releasing protected results. Suppress
  late responses on the client. Never report deletion complete on intake.
- Persist confirmation of the seal in the job. If missing or interrupted,
  keep access denied, report pending and retry by job ID and target epoch.
  Purge data and receipts while retaining the minimal denial marker under
  the retention rule. Missing objects reject ordinary writes. A later
  approved activation must have a new epoch. Stale cleanup must never
  delete a new lifetime. Reconcile markers before restore or reactivation.

### Independent access and lost accounts

- Offer a versioned, self-contained read-only HTML viewer alongside JSON
  export on the free static host. Download it separately in advance and
  verify against a trusted release checksum. Keep a known-good copy and
  a private backup outside the service. Test opening both offline from
  local files with the app origin, Firebase and Cloudflare unavailable.
  No login, network dependencies, remote assets, automatic links, writes
  to storage or upload. Enforce restrictive CSP, validate bounded files
  in formats 2 through 6 locally and render plain text, contacts, repair status,
  schedules including paused tasks and history including removed tasks.
  Test malformed files, mobile file restrictions and keyboard navigation.
  If the viewer cannot run, explain private inspection in a trusted offline
  JSON reader. Never suggest uploading a backup to a public viewer.
- For permanent identity loss, try [Google account recovery](https://support.google.com/accounts/answer/7682439)
  first. Without the original verified identity, offer only a new eligible,
  verified account with a new household, subject to admission limits.
  Show the new destination, validate an owner-held export locally, preview
  and explicitly confirm before import. Verify by read-back. No email-based
  transfer, access to old storage or automatic purge. Handle orphaned
  records and rights requests through the reviewed privacy process.
  Without a backup or restored identity, recovery cannot be promised.

### Disaster recovery

- **Firebase unavailable.** If identity, key validity or revocation cannot
  be verified, lock private views and deny protected calls, including
  exports. No cached identity bypass or offline queue. Preserve eligible
  same-page drafts behind the lock. Resume only after fresh verification
  and revision and operation checks. Independent status checks can
  continue only with a trustworthy registry and remaining budget.
- **Registry unavailable.** Stop admissions and all dependent operations,
  including status and cleanup. Return unavailable, never empty. Preserve
  jobs, forbid initialization and use the saved viewer. On recovery check
  identity bindings, epochs, pending jobs, quota balances and a fictional
  account before reopening. Reconcile delayed requests under lock.
- **Missing, corrupt or rolled-back registry.** Quarantine it. Never
  recreate it on first access. Keep deletion markers and account epochs
  outside household restore. Maintain a separately protected, complete
  deletion journal for registry recovery. Prove independent access,
  completeness through the outage, retention and $0 cost in a drill.
  Reconcile it before reopening any restored registry. Verify account
  bindings against independent evidence, rebuild pending jobs, cancel old
  grants and invalidate restored sessions and status codes. Rotate epochs
  in both stores under a write freeze before reopening eligible accounts.
  Never guess ownership or restore an old epoch on reactivation.
  If that journal cannot be protected and checked for free,
  prohibit registry rollback. With uncertain ownership keep access closed
  and use verified user-held backups for new households.
- Rehearse [per-object point-in-time recovery](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)
  with fictional hosted data. Cloudflare documents a 30-day window and no
  local simulation of this feature. Confirm Free access and deletion
  behavior. Freeze writes, retain a pre-recovery bookmark, restore only
  the affected object, invalidate sessions and receipts, rotate generation,
  reconcile deletion markers, validate and reopen. Never roll back identity
  or unrelated households. Restrict recovery to an audited operator path.
- Proposed recovery targets for logical corruption are the last verified
  good commit and restoration within 24 hours of detection. Measure both
  in a drill. Provider or account loss can exceed these targets. Independent
  recovery then depends on the user's latest private JSON download. Offer
  an export after migration, before replacement and periodically during
  visits. Encourage verification and a separate private copy. Rehearse
  recovery into an empty, isolated environment without the original
  account or provider state. Record the gap since the last export and
   explain that newer changes may be lost. Test the
   [standalone fallback](#independent-access-and-lost-accounts). If independent
   operator backups are required, hold launch until a verified free,
   encrypted, separately controlled destination and purge process exist.

Registry and household updates cannot share a transaction. Reserve an
activation slot, initialize the household once and mark it active only
after verification. Resume interrupted steps by operation ID. For
deletion, deny new access in the registry first, then seal the household
against delayed writes before purging. Only the activation path may
initialize storage. Test failure between every pair of steps. A registry
outage or rollback must never authorize a deleted account.

## Free capacity and operations

### Published limits checked December 13, 2026

The figures below come from provider documentation. Actual account
settings, remaining quotas and hosted performance have yet to be checked.
Subtract other projects, previews and maintenance from shared allowances.
Cloudflare's daily counters reset at 00:00 UTC (05:30 IST). Stored data
continues to count across days.

| Resource | Published free allowance | Implication for MendMap |
| --- | --- | --- |
| [Cloudflare Pages](https://www.cloudflare.com/products/pages/) | Unlimited static requests and bandwidth, HTTPS and a default address | Use `pages.dev`. Serve the app, demo and reader assets without invoking Functions. [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) include 20,000 files and 25 MiB per asset. |
| [Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/) and [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) | 100,000 dynamic requests per day shared across both services, 10 ms CPU per Worker invocation | Route only API traffic through Functions. Check CPU on cold sign-in, signature verification and maximum-size requests. Even a single request can exceed the CPU limit. |
| [SQLite-backed Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) | 100,000 object requests and 13,000 GB-seconds per day | Count registry calls and household calls separately. Allow idle objects to hibernate. |
| [Durable Objects SQL storage](https://developers.cloudflare.com/durable-objects/platform/pricing/) | 5 million rows read and 100,000 rows written per day, 5 GB stored across the account | Include index updates, deletions, sessions, retry receipts, cleanup and database overhead. |
| [SQLite storage per object](https://developers.cloudflare.com/durable-objects/platform/limits/) | Plan for 1 GB per object on Free, checked December 18 | The general table lists 10 GB. The storage-limit error guidance specifies 1 GB on Free. Apply the lower limit independently to the registry and each household. Confirm at M1. |
| [Firebase Authentication on Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) | Standard Google sign-in at no cost. [Account creation](https://firebase.google.com/docs/auth/limits) is limited to 100 per hour per IP address. | Retain standard Firebase Authentication. The 3,000 daily active user limit for social sign-in applies after the optional [Identity Platform upgrade](https://firebase.google.com/docs/auth) on Spark. Check shared-network signups and actual session, lookup, revocation and deletion quotas. |

### Daily activity estimates

Count each active owner once per day across devices. A dashboard read
after sign-in makes **three separate Durable Object requests** in the
[proposed sequence](backend-architecture.md#sign-in-and-activation).
The gateway checks access and budget in the registry, reads the household,
then rechecks registry access before returning private data. The second
registry call protects against access being withdrawn during the read.

Assume each call starts its own [billable RPC session](https://developers.cloudflare.com/durable-objects/platform/pricing/).
One gateway invocation, three object requests and the Firebase revocation
check use different allowances. Count replies only as part of their calls.
A reserve, submit and read-back using this same pattern cost nine object
requests across three API calls. Count login, retries, status, cleanup
and any separate budget settlement in addition where applicable.

| Daily workload per owner | API calls | Object requests at three per call | Owners at 100,000 requests | Owners at the 60,000 planning threshold |
| --- | ---: | ---: | ---: | ---: |
| Light | 10 | 30 | 3,333 | 2,000 |
| Normal | 20 | 60 | 1,666 | 1,000 |
| Heavy | 40 | 120 | 833 | 500 |

Divide each request allowance by the modeled requests per owner and round
down. These figures show the object-request constraint alone, before
background traffic and other limits. Some endpoints use fewer calls and
multi-step operations can use more. Measure SQL rows independently.
For example, a very heavy workload with 120 requests and an assumed three
row writes per request would use 360 writes per owner. The 60,000-write
budget would then fit only 166 owners before other work.

At **250 normal daily owners**, 5,000 gateway calls would use about 15,000
object requests. Keep 250 as the initial test target. At 1,000 normal
daily owners the same calculation reaches 60,000 object requests before
overhead. That hits the expansion stop. Neither 1,000 daily owners nor
10,000 registrations is a demonstrated capacity. Retain the lower cap
until measured peak demand fits strictly below every planning threshold.

### Measure the entire request path

For each flow record the build, test interval and reset boundary, starting
and ending counters, idle baseline, attempts, completions, failures and
peak concurrency. Divide baseline-adjusted deltas by attempted journeys,
including their retries. Reconcile totals against provider dashboards.
Do not double-count retries as separate journeys. Record unexplained
differences conservatively. Record registry calls before and after each
private operation separately from household calls. Record requests for
each step, including paths that stop early. Replace the illustrative
three-call average at M1 with measured counts by journey. Repeat at M3C
and every cap review. Use aggregate counts without user identifiers.

| Journey to exercise at M1 | Include in measured cost |
| --- | --- |
| New document, login, refresh, expiry and logout | Anonymous bootstrap, setup and promotion, popup or redirect helpers, key fetches, exchange, revocation per protected call, page proof, action challenges, session rotation, activity and cleanup |
| Read, create, edit, repair, maintenance, both recoveries and replacement | Worker invocations and subrequests, registry budget reservation and settlement, household pending grant, outcome with indexes, revision, read-back, access recheck before disclosure and eventual cleanup |
| Lost responses, conflicts, cancellation and blocked traffic | Rejected requests before authentication, throttling, verification failures, retries, status, fencing and expiry, including attempts with no successful owners |
| Owner deletion and status | Registry denial, seal, retries, revocation, purge, Firebase removal, final verification, marker retention and code checks |
| External reconciliation and recovery | UID lookups, inconclusive results, quarantine, review, authorized cleanup, recovery rehearsals and operator retries |

Measure Worker CPU per invocation (cold and warm median, p95 and maximum),
network latency, Firebase calls by endpoint and time window, object requests
by role, GB-seconds, SQL rows read and written including indexes, storage
growth and cleanup. Count other projects sharing each allowance. For each
quota window subtract peak background, unrelated and anonymous traffic
from 60% of the published allowance. Divide the remainder by measured
peak usage per active owner for the chosen mix. Use the largest whole
owner count strictly below each threshold. When the quotient is an exact
integer, subtract one. Take the smallest cap across constraints.
Model storage separately by registered owners. Check
burst limits, contention and per-invocation CPU independently. An unknown
critical limit, missing evidence or nonpositive headroom blocks expansion.
Lower caps or stop if a required path cannot fit for free.

### Storage estimates

The December 13 [fictional demo](../src/demo.ts) measurement of **4,934 bytes**
covered format 3 with 10 items and 6 repairs. On December 19 at `46ff175`,
the format 6 demo held 10 items, 6 repairs, one task and two completions
in **5,408 bytes**. The local check used `createDemo` at local noon on
December 19, 2026, `readCollection`, `serializeRecord` and UTF-8 byte length.
Decoding the JSON and serializing again produced identical bytes. Both
measurements exclude hosting overhead. At M1 also measure sparse records,
long histories and the 2 MiB boundary. Cloudflare estimates [about 12 KB for an empty SQLite database](https://developers.cloudflare.com/durable-objects/reference/faq/).
Include tables, indexes, metadata, sessions, retry receipts and a share
of the registry when measuring the average per registered household.
Inactive accounts still occupy storage.

| Average total storage per household | Households within 3 GB |
| --- | ---: |
| 50 KiB | 58,593 |
| 100 KiB | 29,296 |
| 256 KiB | 11,444 |
| 512 KiB | 5,722 |
| 1 MiB | 2,861 |
| 2.25 MiB, allowing 256 KiB overhead on a full collection | 1,271 |

These counts use 3,000,000,000 bytes (60% of 5 GB), divided by the average
and rounded down. **10,000 households require an average of at most
300,000 bytes each**, roughly 293 KiB. MendMap's 2 MiB collection limit
is a validation ceiling. The free tier cannot reserve that much for every
one of 10,000 owners. Forecast growth of existing households before
admitting more. Check available space before large imports and preserve
the previous collection if the new one cannot fit.

### Registry storage budget

Apply the 60% policy separately to the 5 GB account, the single registry
and each household object. The registry has a **600,000,000-byte planning
ceiling** within the shared 3 GB budget. Never add it to that budget.
At 10,000 owners that is at most 60,000 registry bytes each before fixed
costs and safety reserves. Count registry storage only once in account totals.

Measure allocated database bytes including indexes and free pages, fixed
schema, setups, active sessions, unactivated users, quota counters, jobs,
status digests, retained markers and cleanup backlog. Project peak growth
through the next review. Subtract fixed and shared costs, outstanding
reservations and protected space for revocation, deletion and cleanup.
Divide remaining registry budget by measured peak incremental bytes per
owner. Use the same strict rounding rule as for daily demand. Take the
lowest registration cap across limits. If fixed costs already exhaust
the budget, admit nobody.

Check usage before allocations and review aggregate measurements daily
and after spikes. At projected or actual 60% of any object's limit stop
its discretionary growth. For the registry, pause admissions and new
nonessential allocations globally. Preserve reserved safety operations,
run bounded expiry cleanup and verify actual space before reopening.
Unknown readings or failed allocations stop affected operations safely.
Apply stricter [incident thresholds](#automatic-safeguards-against-traffic-spikes)
where needed. Storage does not reset daily. Never buy space or purge
active households to recover capacity.

### Rollout by registered households

For planning, assume 5–10% of registered owners use MendMap on a given
day. The 3,000–5,000 monthly active owner target at 10,000 registrations
assumes 30–50% return at least once a month. Both percentages are
hypotheses. Daily limits still apply on a busy day regardless of the
monthly average.

| Phase | Registration cap | Assumed daily owners | Evidence needed before expanding |
| --- | ---: | ---: | --- |
| Internal testing | 25 | Test all 25 | Prove login, isolation, recovery, maximum-size writes and quota visibility with fictional data. |
| Private beta | 250 | 13–25 | Measure storage, calls and rows per owner. Exercise a busy day with all 250 active and check the read-only switch. |
| Public beta | 1,000 | 50–100 | Rehearse the initial operating target of 250 active owners. Confirm signup, revocation, conflict handling, restore and recovery from throttling. |
| Public release | 5,000 | 250–500 | Check peak traffic, storage growth, support load and projected usage at the next cap. |
| Growth target | 10,000 | 500–1,000 | Test the upper scenario with measured overhead. Keep the lower cap if any planning threshold is reached. Require a fresh review for further growth. |

Enforce the current registration cap atomically in the registry. Advance
only after the next phase stays below 60% of every allowance using
observed usage and a peak-load rehearsal. At 20,000 registrations the
same activity assumptions predict 1,000–2,000 daily owners. At 50,000
they predict 2,500–5,000. Both ranges reach or exceed the normal
request budget even if storage fits.

### Spending controls and quota response

1. Before setup, every release and each increase in registrations, the
   release owner verifies Workers Free, Firebase Spark and the associated
   Google Cloud project's billing status. Use a dedicated project free
   of payment instruments, billing links and trial credits. Linking a
   [Cloud Billing account automatically upgrades Firebase to Blaze](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans).
   Restrict billing association and plan changes in both consoles to the
   owner. Remove those permissions from developers, CI and runtime roles.
   Document the check without publishing account details.
2. Keep PDF and OCR processing on-device. Avoid polling, persistent sockets,
   scheduled keep-alives and unnecessary writes on unchanged reads. Enforce the
   [request limits](#authorization-and-abuse-prevention) and collection
   limits server-side. Never skip authorization to save quota.
3. Review aggregate provider counters daily during rollout and after
   spikes. Compare actual and projected consumption with each quota
   separately. Act on the first limit at risk. Keep the free-plan
   restrictions in place even if monitoring fails. Recheck provider
   terms monthly and after any account or permission change. Reject paid
   monitoring, backups, bot protection, email, SMS, domains, functions,
   support and automatic upgrades. If billing appears or free terms
   change, freeze expansion, suspend affected billable operations and
   have the owner verify charges and restore free-only settings before
   resuming. Budget alerts alone cannot enforce zero spend.

### Automatic safeguards against traffic spikes

Use the lower of each phase budget and the remaining free allowance.
Deduct other account traffic first. For a dedicated account the normal
60% daily envelope is 60,000 dynamic requests, 60,000 object requests,
60,000 SQL writes, 3 million rows read and 7,800 GB-seconds. Keep stored
data within 3 GB and respect the [per-object budget](#registry-storage-budget).
Reserve part of the remaining capacity for revocation,
deletion, recovery and export. Count the cost of enforcement itself.

- Use short-window controls to slow anonymous bursts. Cloudflare's
  [location-based rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
  are approximate. Prove availability for the chosen hosting setup.
  Treat them only as an early filter. A rejected request can still use
  a Function invocation.
- At the registry, reserve a conservative allowance for each accepted
  action atomically before dispatch. Use separate budgets for enrollment,
  reads, writes and essential account actions. Include concurrent and
  in-flight work, index changes, receipts and storage growth. Bound
  reservations and reconcile abandoned operations safely. Avoid extra
  per-request counter writes where a bounded allocation suffices.
- Automatically pause enrollment on abnormal signup volume, stale usage
  information or projected exhaustion before reset. Throttle traffic
  before the registry becomes saturated. Apply the most restrictive
  applicable action below to current or projected usage. Fail closed on
  unverified sessions or unavailable budgets. Keep a manual emergency
  switch. Prove it works without paid monitoring or a remote schedule.
- The app cannot guarantee capacity for requests that reach Cloudflare
  before application checks. Rehearse a sudden cutoff as well as gradual
  throttling. Treat the threshold responses as best effort. The free
  plans and absence of billing authority are the financial safeguard.

| Quota consumed | Operator response |
| --- | --- |
| Below 60% | Continue normal operation within the current cap. |
| 60% | Investigate growth and forecast exhaustion. Hold further expansion. |
| 75% | Pause new registrations. Preserve access for existing owners. |
| 85% | Suspend nonessential writes. Prioritize reads, export, sign-out and deletion. |
| 95% | Enter emergency read-only mode for household records where possible. Reserve remaining capacity for secure access and account safety. |
| 100% | Expect failed operations. Show an outage notice and offer the local backup viewer when available. Never show an empty household, claim an unconfirmed save or switch to paid service. |

After a reset or capacity recovery, verify actual headroom and exercise
sign-in, read, write and export with a fictional account before reopening.
Storage exhaustion requires freeing capacity through authorized cleanup.
Never delete household records to make room. If terms change or the free
service becomes insufficient, halt expansion and review the design.

### Incident response and maintenance

Name a release owner, security contact and backup operator before inviting
users. One person may cover multiple duties subject to the independent
recovery review. Provide a monitored reporting channel with no record
attachments. For suspected exposure, immediately isolate affected routes,
stop writes if integrity is uncertain, revoke compromised access, rotate
credentials and preserve minimal redacted evidence with restricted access.
Record detection time, affected data categories, scope and containment.
Have the responsible owner determine regional notification deadlines,
document decisions and notify affected users, providers or authorities as
required through an approved channel. Require isolation and recovery
retests, owner sign-off and a dated incident review before reopening.

Review dependency advisories weekly, before release and on urgent notices.
Cover Firebase, Worker tooling, PDF.js, Tesseract and transitive packages.
Use the lockfile, inspect dependency and build-script changes, review
bundled reader assets and exclude secrets from builds. Block releases
with unresolved exploitable critical or high-severity findings. If a
reader needs isolation, disable that feature and preserve manual entry.
Use free tooling and record decisions, patch verification and residual risk.

## Delivery and release gates

Each stage below is future work. Stop at a failed gate and record the
failure. The published limits and demo size inform the proposal. No
backend tests, provider configuration or deployments have been performed.

### First feasibility check

After approval, use a disposable free environment with fictional records
and no production credentials. Run this check before building the full
backend. Record the exact configurations, build and provider counters.

| Check | Required evidence |
| --- | --- |
| Auth and CPU | Measure cold and warm login, cookie issuance, verification, revocation and simultaneous sign-ins. Record median, 95th percentile and maximum gateway CPU separately from network time. Require margin below the [10 ms Worker ceiling](https://developers.cloudflare.com/workers/platform/limits/) and no resource-limit errors. Validate large bodies inside the private object. |
| Activation and shared profiles | Prove restricted setup, one-time promotion and fresh active credentials. Exercise an already signed-in Google session, canceled chooser, wrong UID and isolated browser handoff. Record where Google reused existing consent. |
| Registry headroom | Reconcile registry and account bytes separately. Simulate a constrained registry with a healthy account. Prove admission stops while safety operations fit. |
| Mobile continuity | On Safari, mobile Chrome and private browsing, exercise blocked popups, restricted third-party storage, expiry during item, maintenance and repair editing and a backup preview. Require safe same-page resumption after reauthentication, no draft exposure to another account and an explicit warning before leaving. Verify offline sign-out, suspended tabs and restart separately on physical devices. |
| Storage and isolation | Round-trip a 2 MiB collection, reject one byte over, prove two-owner isolation, recover a missing item with schedules, history and repairs and separately recover one repair for an existing item. Exercise hosted recovery. Verify the private binding has no public route. |
| Capacity and cost | Complete the [full request accounting](#measure-the-entire-request-path) for every journey. Reconcile counters and derive the smallest safe cap. Inspect billing, permissions, logs and headers. Demonstrate automatic pauses, read-only operation and a safe outage with simulated low limits and no spending. |

If any check fails, keep the browser-only release available under the
[legacy cost policy](#legacy-site-exit). Review a free redesign and rerun
the failed check. Never relax revocation, owner isolation or validation
to meet a resource limit.

### Implementation stages after approval

The [implementation roadmap](backend-roadmap.md#milestone-map) breaks
these stages into separately reviewable milestones. The
[operation contracts](backend-architecture.md#operation-contracts) specify
what crosses the network and how failures reach the owner.

| Stage | Deliverable and proof required to proceed |
| --- | --- |
| 0. Approve scope | Confirm Google-only login, new public address, migration UX, provider terms, privacy contact, pilot limit, operator and recovery targets. Verify no payment requirement and no paid services enabled. |
| 1. Prove feasibility with fictional data | Start with sign-in, revocation and CPU measurements. Complete the [feasibility checks](#first-feasibility-check) in isolation. Stop if any requires a paid feature. |
| 2. Establish the backend | Add versioned storage migrations, registry and session lifecycle, deny-by-default API, shared validation, transaction and retry tests. Demonstrate a failed write preserves the last good revision. Keep the current release unchanged. |
| 3. Connect the app | Introduce the asynchronous repository, account screens, conflict recovery, repair actions, maintenance, migration, export, individual item and repair recovery, replacement, local viewer and deletion. Verify the full repair-call exercise after clearing an isolated test profile and signing in elsewhere. |
| 4. Internal testing and private beta | With separate authorization deploy an isolated candidate. Follow the 25-owner internal phase, then admit up to 250 consenting owners after privacy and security review. Repeat a cold login after an idle period. Resolve every data-loss, cross-account or false-save issue before expansion. |
| 5. Public beta and release | Approve the exact build and public audience separately. Follow the [registration caps](#rollout-by-registered-households). Publish the limits, outage and migration guidance, check counters and repeat two-account smoke tests with fictional records. Keep an independently tested previous cloud build available. |

### Verification checklist

- **Operations.** Before real data, record dated evidence of billing
  restrictions across all consoles, dependency review, credential rotation,
  operator recovery, a simulated incident and an approved privacy notice.
  Exercise the quota controls using low test limits. Check static and API
  routes independently during cutoff. Repeat the critical checks on each
  release candidate and before raising registration limits.
- **Isolation.** Use two fictional owners with identical item IDs. Try
  anonymous, expired, revoked, wrong-project and wrong-owner requests
  for reads, changes, export, restore and deletion. Check invalid origins,
  missing CSRF tokens, replay, sign-out across tabs and preview isolation.
  No foreign data, side effects or sensitive logs are acceptable.
- **Recovery and lifecycle.** Prove both recovery actions preserve newer records.
  Require the [individual repair acceptance cases](backend-roadmap.md#individual-repair-acceptance-cases)
  before the first release. Confirm only the chosen repair crosses the network.
  Test conflicts across both ID types, stale files and snapshots, canceled
  confirmation, receipt expiry, full retry ledgers and a lost response.
   Interrupt owner deletion before and after purge and Firebase removal.
   Test external reconciliation separately with present, disabled, missing,
   recreated and unverifiable identities. Prove no unauthorized purge.
   Restore a pre-deletion copy and prove the deleted household stays blocked.
  Exercise operator lockout and recovery from a user-held export alone.
- **Integrity.** Exercise version 1 keys, backups in formats 2 through 6, full
  limits and one byte over, malformed dates and URLs, duplicate IDs,
  orphan repairs, removed tasks with history, partial terms, leading zeroes and six currencies.
  Compare exports after reload. Race edits and replacement on two devices.
  Drop the response after commit, retry and prove exactly one change.
  Test cancellation, new drafts, permission denial and quota recovery.
- **Privacy and usability.** Inspect network payloads, browser storage,
  caches and redacted logs with fictional markers. Test OCR cancellation,
  backup viewing during API failure and same-account recovery after expiry.
  Check keyboard, focus, announcements, contrast, reduced motion, 320 px
  reflow and axe. Record physical phone and screen-reader results separately
  from browser emulation.
- **Build and operations.** Follow the [repository checks](../README.md#tests-and-checks)
  with the lockfile, tests, lint, fresh build, default Playwright and
  touch WebKit. Add server type checks, provider integration tests and
  hosted restore drills. Check native locks and sibling tabs on the legacy
  path. Keep real records out of tests and evidence.

**Rollback.** Use additive database changes and a versioned API compatible
with the previous cloud build. Freeze writes, verify the last committed
revision, roll back the application and retest both accounts. On the first
release use a read-only cloud recovery build if necessary. The old static
Site cannot serve cloud data. Never switch users back to an outdated
browser copy or restore a database just to undo a code change.

After approval and implementation, update the [README](../README.md),
[architecture](architecture.md), [deployment checklist](deployment.md)
and [evidence pack](evidence-pack/README.md) with actual behavior, build
identifiers, readings, failures and remaining gaps. Keep push, publication
and remote automation approvals separate.
