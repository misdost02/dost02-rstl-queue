# Controlled hosted integration runbook

## Status: BLOCKED — no isolated hosted target

The pending migrations are deployed to DOST02-RSTL. Creating a distinct preview
branch requires Supabase Pro or above. No plan upgrade was authorized or made.
The branch named `queue-integration` is marked DEFAULT and points at the parent
project; its name does not establish isolation. Never run fixture setup there.
See [deployment evidence](database-deployment.md).

## Resume requirements

1. Project owner enables a plan supporting branching, or explicitly approves a
   different isolation strategy. Do not create another project to bypass entitlement.
2. List branches and verify a non-default branch with a project reference distinct
   from `ezisgvhbwabszmutwwek`. Confirm service health and migration history before use.
3. Inspect Auth configuration on that isolated target. Enable anonymous Auth there
   through supported settings if necessary; the currently available connector's
   update_auth_config does not expose anonymous-sign-in enablement. Do not weaken
   parent Auth, enable auto-confirm globally, or allow wildcard redirects.
4. Configure a private development/preview deployment only, using `.env.example`.
   Supply its distinct Supabase URL/publishable key through local ignored or hosting
   environment settings. Keep secret/service-role keys server-only and out of tests,
   logs, Git and browser bundles. Keep AI disabled. Use an exact approved HTTPS
   preview origin for Auth redirects; do not change production hosting.
5. Use synthetic test identities only: two independent anonymous clients A/B,
   one non-staff authenticated identity, and two explicitly approved synthetic staff.
   Provision passwords via a secret manager, not this document or committed fixtures.
   Review catalog fixtures separately from the unapproved production catalog.
6. Keep application intake disabled. Any temporary database intake/session opening
   must be restricted to the verified isolated target and closed after the run.
   Log target reference and fixture IDs, never JWTs, passwords or client contact data.

## Required hosted evidence

- Real Auth-issued JWTs: owner access succeeds, A cannot read B via PostgREST,
  estimate RPC, or Realtime; anonymous-without-session access fails.
- Subscribe A and B through independent WebSockets; update each via approved staff
  RPC and confirm delivery only to the authorized owner/staff. Verify reconnect,
  token refresh, unsubscribe cleanup and absence of internal event/member data.
- Non-staff/anonymous staff mutations and digest calls fail. Approved staff browser
  sign-in, membership guard and version-conflict behavior succeed.
- Concurrent check-in idempotency, single-Counter calls and reopening are verified
  through hosted APIs, not merely privileged SQL/JWT-claim simulation.
- Digest output contains aggregates only; cooldown works across requests; preview
  origin succeeds and a foreign Origin fails. Do not enable the optional AI provider.
- Verify actual Android/iPhone alert behavior separately; emulation is not sign-off.

## Cleanup and release boundary

Close the isolated session, disable isolated intake, sign out/revoke synthetic
sessions, and remove only recorded fixture identities/data or the verified
non-default disposable branch with explicit authorization. Never reset/delete the
default branch. Recheck parent intake=false and no parent fixture writes.

Until these checks pass, existing local results (101 unit/SQL tests, 12 real
PostgreSQL concurrency scenarios and 4 mobile Chromium checks) are not hosted
Auth/PostgREST/Realtime acceptance. Privacy, retention, catalog, hours and physical
device approvals remain separate release gates.
