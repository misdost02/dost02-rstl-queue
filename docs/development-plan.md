# Development roadmap

## Project
DOST02-RSTL sample drop-off and client queue application.
Supabase project: `ezisgvhbwabszmutwwek`.

## Agreed technical direction
- Next.js App Router, TypeScript, Tailwind CSS, Lucide icons.
- Supabase PostgreSQL, Auth, RLS, and Realtime.
- Login-free anonymous Auth for clients; explicit protected staff membership for staff privileges.
- Clients can read only their own tickets; subscription filters are not authorization.
- Atomic daily numbering by Asia/Manila date: W for water, F for food, P for plant extract.
- Version-controlled reviewed migrations; inspect existing project before changes.
- Server-only secrets and AI integration; send only aggregate metrics to AI.
- Browser audio requires activation; Wake Lock and vibration are best-effort. Document manual fallback.

## Steps and acceptance gates
- [ ] 1. Finalize laboratory configuration. See laboratory-configuration.md; obtain staff approval.
- [ ] 2. Initialize application and environments. Verify lint, types, production build, and local development.
- [ ] 3. Inspect Supabase and build migrations. Preserve unrelated objects; test atomic numbering under concurrency.
- [ ] 4. Implement Auth, explicit staff membership, RLS, and secure RPCs. Prove ownership isolation and no privilege escalation.
- [ ] 5. Build client check-in and digital ticket. Validate mobile UX, idempotency, refresh/session recovery.
- [ ] 6. Implement private alerts. Verify targeted call/recall, browser fallbacks, and reconnection.
- [ ] 7. Build staff console. Verify transitions, audit history, and concurrent staff conflicts.
- [ ] 8. Add private position/wait estimates. Match staff ordering, holds, priority, and available bays.
- [ ] 9. Add staff-only daily digest. Verify Manila boundaries, aggregate calculations, no PII, and AI fallback.
- [ ] 10. Run security and acceptance tests. Include anonymous enumeration denial, cross-client read/subscription denial, concurrent numbering, retries, midnight reset, recalls, offline recovery, and accessibility.
- [ ] 11. Deploy and pilot. Review migrations, configure Auth/Realtime/Vercel, provision staff, smoke test, print QR, train staff, and test manual fallback before go-live.

## Current status
Step 1 in progress. Configuration is a draft until the laboratory approves unresolved settings.
Do not treat proposed defaults as approved requirements.

## Step 1 progress
- Eight supplied service posters transcribed in service-catalog.md, including methods, listed fees, and packages.
- Confirmed: one intake counter; urgency requires staff approval before priority.
- Operating hours deferred by user. Service matrix compatibility, feeds scope, plant extract panel/fee rules, and remaining operational policies still need approval.
- One-counter design supersedes earlier multi-bay UI/capacity examples.

### Additional Step 1 confirmations
- All water tests/packages apply to both potable water and wastewater.
- Add category with exact display name Feeds; numbering group pending confirmation.
- Phytochemical screening is one combined three-target panel for PHP 487.50, superseding earlier independent target-selection assumptions.
- Current PHP fees may be displayed for reference; queue-only scope excludes quotations, billing, and payments.

### Queue workflow confirmations
- Feeds shares the daily F sequence with food.
- One receiving counter, client-facing label Counter.
- HOLD/NO_SHOW requeues join the end; preserve original arrival timestamp and use a separate queue-entry timestamp for ordering.
- Authorized staff can create tickets for clients without phones and call numbers verbally; audit staff-assisted creation.

### Preparation, carryover, and privacy decisions
- Preparation posters transcribed in sample-preparation.md; show supplied requirements without inferred temperatures, volume summation, or automated acceptance decisions.
- Unfinished tickets carry over to the next operating day; retain original numbering date and ticket history. Reopening ordering/state behavior remains to be confirmed.
- Staff-assisted clients without a contact number may have NULL contact_phone; self-service still requires it.
- No approved privacy notice or retention policy exists. Drafting and authorized review are production-readiness gates; use synthetic PII during development.

### Carryover and privacy follow-up
- Approved: carried-over waiting tickets precede new arrivals subject to approved urgency; explicit requeues still go to the end.
- Reopening CALLED/HOLD state proposal awaiting explanation and user decision.
- Requested privacy notice draft and retention decision sheet created; approval remains pending and no production policy is implied.

### Approved reopening and privacy framework
- User approved reopening status rules: CALLED -> WAITING retaining position/history; WAITING unchanged; HOLD unchanged; RECEIVED/NO_SHOW unchanged. Explicit HOLD/NO_SHOW requeues still go to end.
- Reopening must be audited, idempotent, and scoped to a previous operating session; mechanism/timing awaits schedule decision.
- Governing framework confirmed by user: Philippine Data Privacy Act of 2012 (RA 10173), https://privacy.gov.ph/data-privacy-act/ . Privacy drafts and retention durations remain unapproved.

## Implementation handoff — Step 2 scaffold
User authorized proceeding with development while outstanding Step 1 settings remain pending. Step 1 is not fully signed off.
- Added Next.js App Router/TypeScript/Tailwind/Lucide scaffold and responsive informational client page.
- Live check-in remains disabled; staff routes contain no data and no credential form.
- Added environment template, unused Supabase client factories, lint/types/tests/build scripts, CI, and setup README.
- Local Supabase configuration, migrations, auth lifecycle, RLS, and actual queue functionality remain future work; Step 2 environment work is not fully complete until local/test backend setup.
- Verified production build, type checking, and three configuration tests. Dependency audit after updating test tooling reported zero vulnerabilities.

## Step 3 foundation progress
- Read-only hosted metadata inspection found no application tables/policies in checked schemas, no recorded migrations, and no Realtime published tables.
- Prepared an unapplied foundation migration with ticket schema, catalog tables, membership, internal numbering allocator, and read-isolation RLS. No hosted changes.
- Initialized local Supabase CLI 3.5.0 configuration (local anonymous sign-in enabled). Docker/psql unavailable here; full stack and multi-connection concurrency are not verified.
- Embedded PostgreSQL tests cover basic RLS, write denial, membership distinction, date-scoped counter increments, and numbering over 99; see database-foundation.md for limitations and remaining gates.
- Step 3 remains in progress; no claim of complete Auth, Realtime, workflow, catalog seeding, or concurrency verification.

## Hosted database and Step 4 progress
User explicitly authorized hosted database creation. Applied foundation and secure operations migrations to DOST02-RSTL; local migration filenames match hosted versions 20261203162347 and 20261203162443.
- All ten application tables verified RLS-enabled; one Counter, no tickets/staff seeded; database intake remains disabled.
- Added membership-checked operating-session lifecycle, idempotent ticket creation, service validation, atomic numbering, staff actions, optimistic conflict checks, single-counter calls, and audit events.
- Reopening retries preserve newly called tickets; explicit held/no-show requeues go to end within priority ordering.
- Twenty embedded SQL/config tests pass. Hosted metadata/privilege verification passed; real multi-connection and Auth/Realtime device tests remain pending.
- Step 4 remains in progress: actual Auth integration, staff provisioning, and Realtime isolation are not complete.
- See database-deployment.md for authoritative current deployment state; earlier unapplied-foundation notes are historical.

## Staff Auth integration progress
- Added email/password login/logout server actions, verified-user + explicit active membership guards, request cookie refresh, and private/no-store staff responses.
- Initial protected workspace queries unresolved tickets and submits membership-checked versioned ticket RPC actions. Realtime and full console UI are pending.
- Missing app environment configuration fails closed; no credentials/keys were retrieved and no staff accounts or memberships were created.
- 34 tests pass including mocked Auth/action boundaries. Successful real hosted login/refresh and revoked-member HTTP tests remain required; see staff-access-setup.md.
- Client anonymous Auth bootstrap and check-in workflow remain next, behind the existing disabled intake gates.

## Client check-in implementation progress
- Added category-compatible form, PHP reference fees (no totals), approved preparation reminders, and combined phytochemical panel presentation.
- Added anonymous-session bootstrap with staff-session preservation, pre-RPC request-token persistence, owned-ticket recovery, and manual private ticket refresh, all behind disabled live intake.
- Added /demo with fixed synthetic contact fields, a clearly labeled subset catalog, and visual ticket/status simulation; no Auth, storage writes, or Supabase submissions on the demo path.
- 47 automated tests pass; production build/lint/types and HTTP route smoke checks passed. Real browser/Auth/device tests remain pending.
- Next stage: Realtime owner-isolated subscriptions and mobile alerts/Wake Lock. Catalog seeding, Auth configuration, operating hours, and privacy/retention approvals remain unresolved gates.

## Step 6 — client Realtime and alert code
- Prepared ticket-specific UPDATE subscription with verified owner-scoped re-fetch, version ordering, reconnect/visible-tab fallback, and identity-change cleanup.
- Added full-screen CALLED overlay, gesture-enabled two-tone audio and supported vibration, local acknowledgment/recall handling, and best-effort Wake Lock status/reacquisition. Demo can exercise APIs without backend writes.
- Prepared UNAPPLIED ticket-only publication migration 20261204123710. No hosted SQL/configuration changed this turn; intake gates remain disabled.
- 59 automated tests pass. Actual two-client hosted Realtime, browser/mobile alert and Wake Lock tests still required; do not mark security acceptance complete. See realtime-alerts.md.

## Step 7 — reception console code
- Added distinct CALLED/WAITING/HOLD/NO_SHOW sections, exact counts, per-section pagination, joined analysis/method details, and ticking elapsed-duration labels.
- Added debounced staff Realtime-triggered refresh plus visible-tab 15s fallback and membership verification. Server page/action guards remain authoritative.
- Added assisted intake form and authorized creation action: optional contact phone, active category-mapped services, retry-stable request ID during open form, no fake client identity or automatic urgency approval.
- No hosted changes or release-gate enablement. Operating-session controls, catalog seeds, environment configuration, and actual Auth/two-staff/Realtime tests still pending.
- 70 automated tests, build, types, and lint pass. See staff-console.md for implementation limits and acceptance checklist.

## Step 8 — private queue estimates
- Added owner-only SQL aggregate RPC, matching approved priority/queue-entry/ID ordering across all carryover dates. Includes single Counter workload and sample-weighted clients ahead; excludes held/no-show/completed tickets.
- Closed operating sessions retain position but show no minutes; no schedule assumptions. Initial heuristic is explicit, not a service appointment or test-result turnaround promise.
- Client panel polls only its aggregate result with verified anonymous identity, version/status matching, error clearing and 90s expiration. Demo clearly labels illustrative values.
- Migration 20261204123727 is prepared/UNAPPLIED remotely. No hosted changes or intake enablement.
- See queue-estimates.md for limits and verification. Next planned feature is aggregate-only daily operations digest.

## Step 9 — aggregate daily operations digest
- Added staff-only same-origin POST endpoint, SQL-calculated Manila daily metrics, explicit numeric allowlist, distributed per-staff cooldown, and optional server-only OpenAI 3-bullet summary with deterministic fallback.
- Added staff report dialog with source/definitions, metrics, and category breakdown. No names/contact details/companies/ticket tokens sent to AI; no reports persisted.
- Migration 20261204123749 is UNAPPLIED remotely; no hosted settings/keys/PII or live AI calls changed/made. AI is off by default and needs approved key/model plus processing review.
- 101 automated tests and lint/types/build pass. Provider tests are mocked; actual hosted HTTP/Auth/provider verification remains pending. See daily-digest.md.
- Next roadmap stage: security/concurrency and end-to-end acceptance verification, including resolving environment/deployment gaps rather than treating implemented code as live production.

## Step 10 — verification progress (not production sign-off)
- Added isolated PostgreSQL 17.12 multi-connection runner: 12 scenarios pass, including 16 simultaneous check-ins, 12 creation retries, two distinct staff conflicts, one-Counter races, reopening idempotency, SQL-role privacy, and digest cooldown.
- Added mobile Chromium Playwright acceptance suite: 4 tests pass covering disabled intake/staff guard, no-write demo, alert acknowledgment/recall and instrumented Wake Lock/vibration cleanup, plus digest origin/config checks.
- npm run verify and CI now include tests/concurrency/build/browser; dependency audit reports zero vulnerabilities. Vitest remains 101 passing tests.
- No hosted or physical-device tests performed and no production settings changed. Auth claims in SQL harness and device vibration/Wake Lock in browser tests are synthetic.
- Step 10 remains IN PROGRESS; see acceptance-verification.md for explicit pass/pending matrix and blocking release gates.

## Deployment follow-up
Realtime, private estimate, and digest migrations are now deployed. Earlier UNAPPLIED entries above are historical. Intake remains disabled. Isolated hosted integration setup is BLOCKED by Supabase Pro branching entitlement; no hosted Auth/Realtime acceptance is claimed. See database-deployment.md and supabase-integration.md.
