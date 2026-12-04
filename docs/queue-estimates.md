# Private queue-position and waiting-time estimates

## Database calculation
Prepared migration: `supabase/migrations/20261204123727_private_queue_estimate.sql` (now deployed to hosted Supabase; see database-deployment.md).

`get_my_queue_estimate(ticket UUID)` requires Auth identity and exact ticket ownership before reading any other queue rows. Unowned, staff-assisted, nonexistent, and unauthenticated requests receive no queue aggregate. Staff membership alone does not authorize arbitrary-ticket queries through this RPC. Only authenticated callers can execute it; it grants no additional direct table access.

Return fields: own ticket ID/version/status, waiting position, count of waiting tickets ahead, heuristic minutes, session-open flag, and calculation timestamp. No other-client IDs, numbers, names, companies, categories, sample counts, phones, or tokens leave the function. Aggregate workload/counts necessarily reveal coarse operational activity; do not claim zero inference or expose a public metrics feed.

WAITING ordering exactly follows the console: approved priority descending, queue_entered_at ascending, ID ascending. Includes carryovers from all dates, excludes HOLD/NO_SHOW/RECEIVED, and respects requeue timestamps. Client urgency declarations do not confer priority. A priority-approved requeue keeps its approved priority group under existing rules.

Workload heuristic for one Counter: 4 minutes per client + 1 minute per extra sample. Waiting time sums work of waiting clients ahead plus full estimated work for the currently CALLED client, excluding the owner's own future service time. Does not subtract elapsed call time because called_at changes on recall and does not measure actual progress. Thus estimates may overstate remaining current service, and are not appointment times or laboratory analysis turnaround times.

When operating session is closed: retain waiting position, return NULL minutes. No opening schedule/next-day arrival prediction is invented. CALLED has no waiting position and zero minutes only with an open session; other non-waiting statuses have neither a position nor a time estimate.

## Client integration
The digital ticket calls only this owner-authorized aggregate RPC, after verifying an anonymous identity. It never loads other clients' rows to calculate a position. Refreshes on own ticket changes, visible-tab intervals (~30s), visibility/focus/online return. An own-ticket-only Realtime subscription cannot signal other clients' changes; this aggregate polling deliberately avoids weakening RLS.

ID/status/version checks suppress mismatched estimates. Errors clear rather than silently retain successful estimates; estimates expire from the UI after 90 seconds without a successful result. Last-calculated Philippine time is visible. Calls are best-effort while visible, not background notifications.

The demo displays a clearly labeled illustrative fourth position with three synthetic clients' workloads (1, 3, 2 samples -> 15 minutes). No backend call occurs in demo mode. No real position is fabricated when the RPC is unavailable.

## Verification and limitations
84 automated tests pass, including embedded PostgreSQL ownership denial, execution grants, priority, declaration-only ordering, carryovers, deterministic ties, weighted samples, called work, closed-session behavior, held exclusion/requeue ordering, plus display/version helper tests. These do not constitute hosted HTTP/Auth or device end-to-end verification.

No hosted SQL, credentials, intake settings, or Realtime settings changed this turn. Apply the reviewed migration through a recorded operation before enabling the real UI; align its filename to the returned hosted migration version. Never reapply existing deployed migrations. Production gates still include privacy/retention, schedule, catalog compatibility, abuse controls, and actual multi-user testing.
