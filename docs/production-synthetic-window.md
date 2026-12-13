# Explicitly authorized production synthetic window

Operator authorized a publicly reachable synthetic-only window on the production
URL, superseding preview-only scope for this run. AI remains false. No real-client
release/privacy approval is implied. Main branch is not modified.

Applied acceptance_schedule as hosted version 20261213120352 (five prior migrations
untouched). Local migration renamed to match hosted history. Hosted connector used
guarded pg_get_functiondef replacements to preserve existing RPC definitions and
permissions; semantic changes match the local full definitions. Do not replay.
Loaded 36 poster services and 76 category links; retain approved catalog on cleanup.

The production UI requires QUEUE_PRODUCTION_TEST_WINDOW=synthetic-only independently
of the existing preview flag. Set NEXT_PUBLIC_ACCEPTANCE_SCHEDULING=true only after
schema deployment. UI carries an explicit synthetic-only warning. No API isolation
is implied by that warning: this is publicly reachable during the authorized run.

Database creation also enforces intake_expires_at. The operator window is one hour
from opening, with the exact deadline recorded in .verification. After expiry, NEW
creation is rejected without needing cron/process uptime. Idempotent retrieval of
previous creations remains possible. Expiry does not delete fixtures, change the
intake_enabled boolean or close the operating session automatically.

On 'testing done': disable intake first, close recorded session, clear pointer and
expiry. Inventory and remove only identified synthetic tickets/dependencies and
confirmed test Auth identities; reconcile uncertain accounts, never mass-delete.
Remove only test holiday entries recorded during the run; preserve catalog/staff.
Set production opt-in off and rebuild production. Scheduling may stay on for staff.
Old immutable pages cannot bypass the closed/expired database gate.

Hosted rollback-only preflight confirmed expired creation rejection, mixed-service
scheduled date, future CALL rejection. No ticket/session from preflight persisted.
This is SQL evidence, not a hosted browser/Auth/Realtime test result.
