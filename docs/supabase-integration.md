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

## Approved shared-project follow-up

User approved controlled synthetic testing on the free-plan existing project.
This supersedes isolation as a prerequisite for scoped tests, not the prohibition
on opening public/database intake without separate explicit approval.

Baseline verified: Auth users=0, staff=0, tickets=0, intake=false, current session=NULL.
Auth inspection: anonymous users disabled, email enabled, email auto-confirm=false,
phone disabled, refresh_token_rotation_enabled=true, JWT expiry=3600.
Set site_url and uri_allow_list to exactly https://dost02-rstl-queue.vercel.app
using update_auth_config; no wildcard redirects added. All unrelated tool inputs
were null. Returned configuration still reports anonymous users disabled and email
auto-confirm=false. Some unrelated nullable fields differ in the response (including
rate_limit_email_sent and session timeout fields); no claim of exact whole-config
preservation is made. Review those dashboard settings before enabling collection.

Current blocker: connector update_auth_config has no anonymous-users toggle.
Owner must enable anonymous sign-ins through Supabase Authentication settings.
No Auth users, fixture rows, staff assignments or queue sessions were created;
no database intake opening was attempted. Staff identities remain undesignated.
No Vercel project changes were required for the Auth URL update.

## Hosted rollback-only workflow verification

User subsequently approved temporary database intake opening for synthetic tests.
Performed a safer transaction-local test through the Supabase SQL connector:
- Asserted intake false, no current session, tickets/sessions/catalog empty under
  the singleton control-row lock; 3s lock and 15s statement timeouts.
- Used the user-designated active receptionist with simulated JWT claims, not
  a captured real Auth session. No password or token was requested.
- Created a temporary synthetic service and staff-assisted ticket through RPCs.
- Verified closed-intake rejection, nullable staff-assisted phone, no automatic
  urgency priority, idempotent creation, CALL, RECALL, RECEIVE, session closure.
- Intake was true only inside the uncommitted transaction. Entire transaction
  explicitly ROLLBACKed, including service, session, ticket, audit and numbering.
- Independent postcheck: intake=false, session=NULL, tickets=0, sessions=0,
  services=0, events=0, numbering counters=0, active staff=1.

PASS is limited to hosted SQL workflow logic with privileged caller/simulated
claims. It does not establish authenticated-role direct grants, hosted Auth JWT
issuance, PostgREST, two-client RLS, Realtime delivery, or Vercel browser behavior.
This sandbox's outbound network is restricted and connector tools do not provide
Auth signup/sign-in or WebSocket clients. No workaround/proxy/test endpoint was
deployed. Full network tests need a permitted execution environment (such as an
operator's machine). Public form remains disabled; no committed intake opening
or remaining test fixtures. Existing designated staff membership preserved.

User also reported successful staff login, reception console without errors,
empty digest/cooldown, sign-out protection and access restrictions. Treat these
as user-reported checks, not independently captured two-client evidence.
