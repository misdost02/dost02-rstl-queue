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
