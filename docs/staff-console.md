# Reception console implementation

## Added
- Independently queried CALLED, WAITING, HOLD, and NO_SHOW sections with exact counts and 25-record pagination per section. Carryovers are included across numbering dates.
- Waiting order remains approved urgency, queue-entry timestamp, then ticket ID. Counts are database totals, not counts of an arbitrary first 100 records. Section reads are independent snapshots, not a transactionally consistent global snapshot.
- Joined requested-analysis name, family, and method on each card. No broad unprotected endpoint was introduced.
- One-second elapsed display: since original check-in for never-called tickets; check-in to latest call when called_at exists. This is explicitly not average wait, first-call wait, or active-business-hours wait. Requeue retains historical called_at.
- Authenticated Realtime table signals debounce a server refresh. Visible-tab 15-second refresh and online/focus/visibility reconciliation remain even without publication. Each automatic refresh verifies Auth and active staff membership before requesting fresh server content; every server page/action independently enforces staff membership and RLS/RPC rules.
- Manual refresh remains available. Realtime event bodies are not used to populate cards.
- Staff-assisted creation loads only active mapped catalog services. Blank phone becomes NULL; no fake phone/Auth user. Urgency remains a declaration. All creation uses the existing authorized RPC and database intake/session gates.
- Request UUID is stable during retries of an open assisted form. Successful result locks the form until explicitly starting another client. UUID/PII are not persisted to localStorage. After uncertain network response, verify queue before reloading; refresh loses an unconfirmed form's retry UUID.

## Hosted/environment state
No hosted migrations, Auth settings, staff accounts, service seeds, or intake controls were changed this turn. Realtime publication migration remains prepared/unapplied. App Supabase configuration and staff provisioning are still required; unconfigured /staff redirects to login/setup.

The full service/matrix catalog is not seeded, so the hosted assisted form has no selectable services until approved seeding. Operating-session open/close controls remain outside this change; staff cannot enable the database release gate from this console. Public check-in remains disabled.

## Verification
70 automated tests passed, covering existing SQL/RLS/workflow tests plus assisted validation, optional phone, allowed categories, UUIDs, action guard denial, RPC flags, closed-intake error, pagination and elapsed-duration helpers. Type checks, lint, and production build passed. These do not replace authenticated browser, two-staff, actual Realtime, or physical-device tests.

## Acceptance checklist still required
- Configure a local/test environment and actual staff identity; verify unauthenticated/non-member/anonymous access denial.
- Verify all four sections, analysis joins, counts, pagination over 25 rows, and carryovers using synthetic tickets.
- Two staff browsers: call one ticket and confirm both refresh without losing in-progress assisted form fields; hold/no-show/requeue/recall/receive remain version-safe.
- Disconnect/reconnect and revoke membership; confirm server denies subsequent reads/actions and client leaves the workspace. No guarantee of instantly erasing already-viewed PII is made.
- Submit assisted creation with missing phone, incompatible service, closed session/intake, and repeated request ID; verify no duplicates and correct audit actor.
- Confirm verbal calling, single Counter, approved priority, and manual fallback with reception staff.
