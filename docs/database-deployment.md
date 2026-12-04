# Hosted database deployment status

## Target and authorization
User explicitly requested proceeding and creating the database in the existing Supabase project. Used **DOST02-RSTL**, reference `ezisgvhbwabszmutwwek`; no new project/database subscription was created.

Applied via the connector's recorded migration operation:
| Hosted version | Name | Repository file |
| --- | --- | --- |
| 20261203162347 | queue_foundation | supabase/migrations/20261203162347_queue_foundation.sql |
| 20261203162443 | secure_queue_operations | supabase/migrations/20261203162443_secure_queue_operations.sql |

Local filenames were aligned to the returned hosted migration versions to avoid accidental reapplication through future CLI migrations. Do not edit already-applied SQL; add a new migration.

## Initial foundation verification (historical)
- Eight public tables: analysis_services, intake_bays, intake_tickets, operating_sessions, service_categories, staff_members, ticket_analysis_requests, ticket_events.
- Two private tables: queue_control and queue_counters.
- RLS enabled on all ten tables.
- Counter names: Counter.
- Zero tickets and zero staff memberships; no client PII or test identities seeded remotely.
- Database intake_enabled = false; current_session_id = NULL.
- anon has no SELECT privilege on intake_tickets.
- authenticated has no direct ticket UPDATE, staff INSERT, or private control UPDATE privilege.
- Four public RPCs executable by authenticated only (not PUBLIC or anon), with additional identity/role checks inside.
- Realtime publication still contains zero tables.
- No Auth settings, keys, secrets, or hosting deployment were changed.

## Implemented RPC contract
- open_queue_session(request UUID): staff-only; idempotent opening request; rejects opening over an unclosed session. Resets previous unresolved CALLED tickets to WAITING, retains queue position and call history, audits resets. It does not enable intake.
- close_queue_session(session UUID): staff-only; checks current session; repeat close is harmless.
- create_intake_ticket(...): requires authenticated ownership, enabled database intake and an open session. Validates active compatible services and details, allocates numbering server-side, audits creation, and returns the original ticket for an owner-authorized request retry. Staff-assisted source requires approved non-anonymous staff and permits blank contact phone. Urgency declaration does not approve priority.
- staff_ticket_action(ticket UUID, expected version, action, note): approved non-anonymous staff only; requires an open session; locks state and checks row version; supports CALL, RECALL, RECEIVE, HOLD, NO_SHOW, REQUEUE, APPROVE_PRIORITY, REMOVE_PRIORITY. Holds/priority approval require a note. Single called ticket enforced. Explicit requeues update queue-entry timestamp, preserving original numbering/history.

All queue mutations lock the singleton control row before ticket changes. This is a deliberately simple serialization strategy for one Counter; real multi-connection tests remain required before release. Staff creation retries use a separate request UUID; no fake client ownership is created.

## Test evidence and limitations
`npm test` executes real SQL in embedded PostgreSQL (PGlite) with synthetic Auth functions/roles. Twenty tests passed after this change, covering baseline isolation and operations. This is not a test of hosted Auth issuance, HTTP APIs, WebSocket delivery, or independent concurrent connections. No full local Docker stack is available in this sandbox.

## Not yet released
- No active catalog seeded; food/matrix and package selection details still require review.
- Hosted anonymous Auth not configured or verified; staff accounts/memberships not provisioned.
- App staff sign-in/session refresh, membership guards, and initial staff action forms are implemented in the subsequent Auth integration. App credentials/staff provisioning and successful hosted Auth verification remain pending. Client form submission, anonymous bootstrap, and owned-ticket recovery have subsequently been prepared behind disabled application intake gates; no hosted Auth end-to-end verification yet.
- Realtime, targeted mobile alerts, queue estimates, AI digest, public rate limiting/CAPTCHA are pending.
- Operating schedule and privacy notice/retention approval are pending.
- Requeue currently retains approved priority; explicit arrival ordering is within priority groups. Confirm detailed urgent policy before enabling intake.

Do not enable queue_control.intake_enabled or publish a working intake form until the missing security/integration/operational gates are approved. Use synthetic data in isolated tests.

## Latest deployment — pending features applied

All five migrations are now recorded on DOST02-RSTL (`ezisgvhbwabszmutwwek`).
The connector returned these hosted versions; local filenames and test references
are aligned to prevent accidental replay. Existing SQL bodies were unchanged.

| Hosted version | Name |
| --- | --- |
| 20261204123710 | ticket_realtime |
| 20261204123727 | private_queue_estimate |
| 20261204123749 | daily_digest |

Post-deployment SQL verification:
- Intake remains false; current session NULL; tickets, staff, digest requests all zero.
- Realtime publishes only public.intake_tickets.
- Ticket and private digest-request RLS enabled.
- Estimate/digest RPC execution granted to authenticated, denied to anon.
- anon ticket SELECT and authenticated direct ticket UPDATE remain denied.
- No Auth settings, API keys, secrets, catalog seeds, or Vercel deployments changed.

The API reported migration versions/timestamps on 2026-12-04, despite this session's
local date being 2026-12-03; the identifiers above are recorded verbatim.

### Isolated integration environment: blocked by plan

The first branch operation returned `queue-integration`, ID
`9325d5b4-bbac-45f6-a2e3-44f4bba48086`, marked **is_default=true**, with both
project_ref and parent_project_ref equal to the original project. A subsequent
list confirmed this metadata. This is NOT an isolated test target. No reset,
delete, merge, test identity creation, or test seed was attempted on it.

Creating a separate `queue-integration-isolated` preview was rejected with HTTP
402 / entitlement_required: branching requires Pro or above. Stopped immediately;
no plan change, retry workaround, or alternative project creation was attempted.
See [controlled integration runbook](supabase-integration.md) for the blocked gates.
