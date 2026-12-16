# Queue operating procedures

## User-confirmed responsibilities and fallbacks

- Staff trigger the opening and closing of operating sessions, manage shared
  holidays, approve urgency, and assist clients.
- If internet access fails, staff use manual queuing outside the system. This is
  not an offline mode of the application.
- If the client alert fails, staff call the ticket number verbally.

Client sound alerts require the ticket page to remain open and visible. Background
notifications/Web Push are not implemented, per the user's explicit decision.

These confirmed operating decisions do not authorize real-client data collection
or reopen intake. Privacy approval and launch authorization remain separate.

## Internet recovery — user-confirmed procedure

- During the outage, staff note the ticket numbers of clients called manually.
- When internet returns, staff locate those existing tickets and mark them as
  RECEIVED in the system. Do not create duplicate tickets for those numbers.
- This reconciliation is performed by staff; no automatic backfill or offline
  synchronization is assumed.
- RECEIVED means the samples were actually received. A verbal call alone does not
  confirm receipt; clients who did not complete handover must not be marked RECEIVED.

## Optional limited offline reconciliation (implemented, not enabled hosted)

After deploying `20261213131309_offline_reconciliation.sql`, enable the server flag
`STAFF_OFFLINE_RECONCILIATION=true`. Keep it off until device/privacy review and
hosted synthetic acceptance testing. This does not enable intake.

Use a single designated staff browser/tab. Click **Save current active queue on this
device** while online; the complete active queue must have at most 500 tickets.
The cached projection contains ticket IDs, displayed numbers, original dates,
statuses and row versions, not client names, contacts or analyses. Locally generated
operation IDs and manual call/receipt times are stored with that projection.

Keep the already-loaded page open during an outage. There is no service worker,
offline navigation/reload support, automatic sync, or client background alerts.
Record a manual call, then confirm receipt only after actual handover. On reconnect,
review the displayed pending receipts and explicitly sync. CALL-only notes are not
sent as live CALL actions: historical calls must not trigger misleading late alerts.
Receipt reconciliation transitions WAITING/CALLED to RECEIVED with an audit event,
without occupying the live Counter or requiring the old session to remain open.
The server checks current staff authorization, recorded date eligibility and ticket
version. Any changed/held/terminal ticket is rejected for manual review; never
silently overwrite a conflict. Uncertain responses can be retried using the same
operation ID; successful retries cannot duplicate the audit event.

Cache has a 24-hour lifetime (enforced on use/load, periodic expiry while open),
is cleared on explicit sign-out, and can be cleared manually with confirmation.
Closed browsers cannot run expiry timers; stale data is purged on next panel load.
This is unencrypted browser storage: use a trusted staff device, not a shared/public
browser. Signing out discards pending records after warning. Expired or cleared
records cannot be recovered; use paper backup and reconcile within 24 hours.
New walk-ins and uncached tickets continue on paper. No offline session controls,
holiday edits, urgency changes, new numbering, or ticket creation are provided.

## Staff acceptance-date views

When acceptance scheduling is enabled, the staff page defaults to **Today &
carry-over**, using the Asia/Manila date. **Upcoming** lists unfinished future
acceptance dates; **All outstanding** removes the date constraint. **Specific date**
shows unfinished tickets assigned to one acceptance date. **History** shows RECEIVED
records for one selected acceptance date (defaults to today), not completion date.
All sections have independent 25-ticket pagination; links preserve view/date.
Changing the view resets pagination. Counts reflect the active filter. Existing
priority and queue-entry ordering remain unchanged. History has no ticket actions.
Future WAITING tickets display eligibility text and a disabled CALL button; database
eligibility checks remain authoritative. Offline cache stays independent of these
filters and includes the full active queue (within its existing 500-ticket limit).
Client scheduling stays automatic; no appointments/date selection were added.

## Reception navigation

Horizontal, keyboard-accessible tabs separate Queue (default), Staff Assisted
Check-in, Calendar, and Offline Syncing. On small screens the bar scrolls sideways.
Sections remain mounted and are hidden rather than removed when switching, retaining
forms, queue filters/pagination and local offline work without navigation. The offline
tab shows the current pending receipt count. Changing queue filters/pagination still
uses the existing server-backed URLs. Daily summary is collapsed within Queue.
Header sign-out, role, connection status and refresh remain outside the panels.
No workflow, authorization, intake flag or database changes accompany this layout.
