# Security, concurrency and acceptance verification

## Outcome
**Local automated gates pass; production acceptance remains INCOMPLETE.** No hosted database, Auth configuration, staff identities, service catalogs, or live-intake controls were changed during this verification stage. No real client data or external AI calls were used.

## Repeatable commands
Requires Node 22.17+ and a non-root Linux x64 environment compatible with the packaged PostgreSQL/Chromium binaries (CI uses Ubuntu).

```sh
npm ci
npm run verify
npm audit --audit-level=moderate
```

`verify` runs lint, types, 101 Vitest tests, the isolated real PostgreSQL test, the production build, and Playwright acceptance tests. CI runs the same stages and audit. Browser setup uses npm-packaged Chromium with package-supplied Linux runtime libraries, not a Playwright CDN download. Full local Supabase/Docker is still not available here.

## Evidence from this workspace
| Layer | Result | Coverage |
| --- | --- | --- |
| Lint / TypeScript / production build | PASS | Application and test code compile |
| Vitest | 101 PASS | Embedded PostgreSQL SQL/RLS/workflow, server action/Auth mocks, privacy allowlists, origin/cooldown, provider failure fallback, estimates and browser API unit simulations |
| Real PostgreSQL 17.12 | 12 scenarios PASS | Independent concurrent TCP connections against disposable local cluster; all migration files execute successfully |
| Playwright mobile Chromium | 4 PASS | Closed intake, staff redirect/setup, synthetic form/ticket, illustrated estimate, no demo backend traffic/localStorage writes, alert acknowledgment/recall, mocked vibration/Wake Lock cleanup, HTTP origin/config failures |
| npm dependency audit | PASS | Zero reported vulnerabilities at verification time (not a permanent guarantee) |

### Real PostgreSQL concurrency details
`scripts/verify-concurrency.mjs` chooses a free loopback port, starts a fresh disposable cluster under ignored `.verification/`, and applies all checked-in SQL migrations. It accepts NO remote connection URL or credentials. Identities and catalog records are synthetic and confined to that cluster. Startup credentials are random; all browser/database artifacts are ignored by Git.

Passed scenarios:
1. All migration SQL, including Realtime publication and both aggregate functions, applies on PostgreSQL 17.
2. Sixteen simultaneous client creations receive distinct sequential numbers; urgency declarations remain unapproved.
3. Twelve simultaneous same-owner/request retries return one ticket, not duplicates.
4. Two distinct approved staff identities call the same version: one succeeds, one returns explicit SQLSTATE 40001.
5. A currently occupied Counter rejects another call.
6. Role-based client reads return only owned rows; foreign-ticket estimate lookup is denied.
7. Clients cannot update ticket status, self-enroll as staff, or access the staff digest.
8. Eight concurrent reopening retries produce one operating session and one reset event.
9. Two staff race to call different tickets: only one occupies the single Counter.
10. Unauthenticated role cannot enumerate tickets.
11. Four concurrent digest calls by one staff account permit one result under the distributed cooldown.
12. Counter allocation separates service dates.

**Important:** the test Auth schema/functions deliberately simulate `auth.uid()` and JWT claims to exercise SQL roles. They do NOT test real signed JWT issuance, Supabase Auth, PostgREST request headers, WebSocket delivery, or hosted default grants. SQL RLS success is not evidence that a guessed-token HTTP request or WebSocket frame was tested.

### Browser test boundaries
`playwright.config.mjs` builds/runs an unconfigured application on port 3010 with AI disabled. It uses Chromium mobile viewport emulation, not an Android or iPhone device. The demo's synthetic contact fields are fixed and no anonymous Auth identity is created.

Vibration and Wake Lock are instrumented browser API stand-ins; the test confirms the app calls/stops/releases them. A real browser AudioContext is enabled, but headless audio is muted: audible output, device speakers, vibration motors, power management and lock-screen behavior remain unverified. The browser has no OS sandbox in this disposable environment; web-origin security is NOT disabled. Tests never browse arbitrary sites or execute user-uploaded pages.

The standard Playwright Chromium download initially failed because its CDN is outside the sandbox network allowlist. The npm-packaged browser required additional package-supplied NSS/NSPR libraries; the config now extracts these. Subsequent four browser tests pass. These setup failures were not application acceptance passes.

## Required hosted/test-environment gates — NOT RUN
Use an approved isolated Supabase test environment and synthetic identities; never open public production intake just to run tests.

- [ ] Deploy pending Realtime, private-estimate and daily-digest migrations via recorded operations and reconcile migration versions. Already-deployed foundation/workflow migrations must not be replayed.
- [ ] Configure the app publishable key/URL and verify hosted anonymous sign-in configuration, staff provisioning, session refresh, sign-out, token expiry and membership revocation. No passwords/keys in chat, test source, URLs, or saved traces.
- [ ] Real HTTP A/B isolation: using each client's genuine issued JWT, query own/foreign rows, request foreign estimate, attempt raw mutations and self-enrollment. Expect no foreign rows and denied writes; token/UUID knowledge must not grant ownership.
- [ ] Actual WebSocket isolation: A/B subscribe to own and guessed foreign IDs; staff calls A; only A receives relevant row/alert. Inspect frames for leaked names, contact details, sample details or tokens. Filter syntax alone is not authorization proof.
- [ ] Staff browser workflow: all sections, service details, counts/pagination, optional-phone assisted creation, uncertain submission retries, priority and requeue ordering, cross-day carryovers, close/reopen and two-staff conflicts.
- [ ] Real device checks: Android Chrome and iPhone Safari, gesture audio unlock, chime, acknowledgment/recall, no vibration support, Wake Lock request/release/reacquire, offline recovery, hidden tab and locked screen. Confirm verbal-call fallback.
- [ ] Real staff digest endpoint: no Auth -> 401, client/nonmember -> 403, repeat -> 429, valid no-store aggregate-only response; approved provider failure/success with actual output inspection. Verify deployment Origin/Host proxy behavior without trusting arbitrary forwarded headers.
- [ ] Privacy/retention, schedule/cutoff, full compatible service catalog/package rules and public abuse controls approved. AI processing terms/budget reviewed before opt-in.

## Release decision
Do not mark roadmap Steps 10/11 complete or enable live intake based on local tests alone. Current automated evidence reduces database race risk and confirms the synthetic UI lifecycle; the hosted Auth/Realtime and physical-device gates above remain blocking release evidence. See docs/database-deployment.md for actually deployed SQL, not merely repository migration files.

## Operator-run deployed checks

`npm run test:hosted` is now available for a trusted computer with access to the
Vercel/Supabase endpoints. See [hosted-test-runner.md](hosted-test-runner.md).
It is deliberately excluded from CI/default verify: staff credentials and explicit
consent to create two anonymous Auth identities must be supplied locally. It never
opens intake or creates tickets. Reports and credentials remain ignored by Git.
Only the no-approval fail-closed path was executed here; no hosted PASS is claimed.
Syntax check, lint, TypeScript, build and all 101 tests pass after these changes.
A date-sensitive fixture collision found during validation was fixed by isolating
foundation ticket/counter rows within each rolled-back local workflow scenario.
