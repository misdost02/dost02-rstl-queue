# Ticket updates and mobile alerts — Step 6 implementation

## Implemented in application code
- Owner-isolated subscription requests UPDATE signals for one ticket ID. A channel filter is NOT the authorization boundary; database RLS remains essential.
- Never render Realtime event bodies. Every signal causes a verified getUser and exact ticket + client_user_id query, then version-checked snapshot reconciliation. Older/foreign snapshots are discarded, including manual-refresh races.
- Subscribe/reconnect and visible/online/focus events re-fetch authoritative state. A visible-tab 30-second fallback check runs even if WebSocket delivery is unavailable.
- Session changes remove the old ticket and its alert controls. Anonymous-session verification errors do not silently create another identity.
- Subscription, Auth listener, DOM listeners, timers, oscillators, and Wake Lock are cleaned up on relevant lifecycle changes.
- CALLED displays a full-screen emerald overlay and Counter instruction.
- Explicit Enable sound & vibration gesture resumes Web Audio and plays a short two-tone test. Calls repeat 660/880 Hz tones and supported-device vibration [400,200,400,200,600] every 4 seconds. No MP3, notification permission, external audio, or AI is involved.
- I'm on my way stops local sound/vibration while retaining the called screen. A fresh recall/version creates a new acknowledgment key. Duplicate snapshots do not restart an acknowledged call.
- WAITING/CALLED request Screen Wake Lock. Visibility return attempts reacquisition; terminal/held/unmounted tickets release it. UI reports awake/requesting/unavailable/released rather than promising success.
- The demo exercises real device APIs only after the user's explicit sound gesture, without Supabase or localStorage submissions. Wake Lock is requested only while the demo ticket is waiting/called.

## Browser limitations
HTTPS/secure context and platform permissions/capabilities affect browser APIs. Vibration is absent on many iPhones; sound may suspend after backgrounding and need re-enabling. Screen locks, hidden tabs, battery-saving, and connectivity can interrupt updates. Timers and fallback queries are visible-tab best-effort, not background push. Always keep a verbal staff-call fallback. Do not advertise guaranteed alerts on locked phones.

## Hosted status
No remote SQL or configuration was changed in this turn. `20261203170000_ticket_realtime.sql` is a prepared, UNAPPLIED migration adding only intake_tickets to the existing Supabase Realtime publication. It does not add anonymous SELECT, publish internal audit/member/control tables, or enable replica identity FULL.

Hosted publication, Auth settings, real credentials, and live client intake remain unconfigured/disabled as previously documented. A SUBSCRIBED WebSocket state alone is not proof of row delivery. Before release, apply the reviewed migration via a recorded operation, align its local filename with the returned hosted version, and verify real two-client isolation. Do not rerun earlier migrations.

## Verification and remaining gates
59 automated tests passed, including simulated AudioContext/vibration lifecycle, interval cleanup, call/recall keys, snapshot ordering, owner-scoped HTTP queries, identity changes, existing RLS/workflow tests, and client/staff validation. Lint, type checking, and production build passed.

These are mocked API/embedded SQL tests, NOT successful physical-device or hosted WebSocket tests. Wake Lock lifecycle needs actual browser/device testing. Before live use:
1. Two independent anonymous users A/B: call A and prove only A receives its row/alert. Verify B cannot SELECT/subscribe to A by guessing its UUID or filter.
2. Inspect network frames: no other-client PII reaches either client; internal event notes are not published.
3. Test authenticated staff membership revocation and client logout/identity replacement while the ticket is open.
4. Test disconnect/reconnect, visibility changes, out-of-order query completion, recalled calls, acknowledgment, held/received/reset states, and stale cached screens.
5. Android/iPhone: unlock audio, call, acknowledge, recall; test Wake Lock rejection/release, vibration absence, battery saver, hidden page, and lock screen.
6. Confirm manual fallback, published catalog, privacy/retention, hours/cutoff, and abuse protection before enabling intake.

The subsequent reception-console stage adds staff-wide Realtime-triggered server refresh and a visible-tab 15-second fallback. Hosted publication and actual two-staff delivery remain pending; see staff-console.md.
