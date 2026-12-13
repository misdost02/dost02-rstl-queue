# Hosted offline reconciliation acceptance

User approved hosted activation and synthetic outage/reconnection test.

- Applied migration `offline_reconciliation` hosted version 20261213131309.
  Local filename aligned with hosted history; do not replay.
- Enabled production STAFF_OFFLINE_RECONCILIATION=true (env ID 1zRLK4gILs4FMjNc).
- Production source ecd11f3d12dbc9c489cfe21e8abfcb47e6ea8605;
  deployment dpl_2nZNnz1khwu1P5tT665SxB96wWyH (initially BUILDING).
- Intake remains false, current session null; no public test opt-in enabled.
- Hosted rollback-only SQL preflight passed anonymous rejection, version conflict,
  receipt update and retry deduplication (one audit/receipt record). Rolled back.
  This is database evidence, NOT a browser outage test.
- Added a separate persistent synthetic STAFF_ASSISTED fixture without opening
  intake or a session: P-900001 / f7f4c873-4883-488a-841c-0fe4956a835e,
  created 2026-12-13T13:14:14.645093Z, version 1, acceptance date 2026-12-12
  to simulate an already-accepted carry-over. No Auth account created. No analyses
  or actual samples attached. Never use this fixture for real handover.

## Browser test (user signed-in session required; pending)

1. Load /staff online on one trusted device/tab. Verify the Offline reconciliation
   panel is visible. Save current active queue; confirm P-900001 is in its list.
2. Turn off Wi-Fi/mobile data (or use browser DevTools offline). Keep this page open;
   do not reload or navigate away. Wait at least 30 seconds to exercise refresh.
3. In the offline panel only, Record manual call for P-900001, then Confirm samples
   received (synthetic simulation). Verify receipt pending sync. No live alert expected.
4. Optionally try sync while offline; confirm the record stays pending.
5. Reconnect, review pending receipt, explicitly sync. Expected success and pending
   count zero. If a conflict occurs, preserve records and report it; do not overwrite.
6. Report completion; operator verifies status RECEIVED, exactly one OFFLINE_RECEIVE
   event and offline_receipts row for this ticket. Then clear local cache.

## Cleanup after report

Keep intake closed. Remove queue_private.offline_receipts rows for fixture FIRST,
then public.ticket_events, ticket_analysis_requests, and the exact intake_tickets
fixture ID above. Never mass-delete other records. Keep approved catalog/staff and
migration; no session was opened. Confirm browser local cache is cleared separately.
Feature can remain staff-enabled; this is not approval for real-data collection.

Local validation: lint/types, 122 tests, build and 5 existing browser tests passed.
The existing browser suite does not cover the authenticated hosted offline panel.

## Completed result

User reported successful sync and no pending receipts. Hosted SQL independently
confirmed P-900001 was RECEIVED, row_version 2, completed_at
2026-12-13T13:18:49.714Z, exactly one OFFLINE_RECEIVE audit event and exactly one
idempotency receipt. This combines user-reported browser evidence with server
verification; it is not an agent-observed browser recording.

Removed only this fixture's offline_receipts, ticket_events,
ticket_analysis_requests and intake_tickets rows after verification. Post-cleanup:
zero tickets, zero fixture receipts, intake false, session pointer null. No Auth
account was created or deleted. Staff offline feature remains enabled. User must
clear the local offline cache using the panel; browser cleanup not yet confirmed.
