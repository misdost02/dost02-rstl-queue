# Client check-in and digital ticket — initial implementation

## Try the safe demo
Open `/demo` or use the demo link on `/`.
- Fixed synthetic contact fields; editable category, count, analyses, and urgency.
- Demonstration subset of poster services, reference PHP fees only. No quote or total.
- Combined phytochemical service includes all three targets for PHP 487.50.
- Demo ticket uses the correct W/F/P group; controls simulate waiting/called/held/received states. Sound/vibration and Wake Lock were added subsequently; see realtime-alerts.md.
- No Supabase client is created on the demo path, no anonymous identity is created, no browser storage writes, and no network submission is made. Refresh resets the demo.
- The demo is not a sample-acceptance decision or a full service/matrix catalog.

## Prepared live flow (disabled)
`laboratory.checkInEnabled` remains false, with a separate database intake_enabled=false control. No configuration or schema was changed remotely this turn.

When approved and deliberately enabled:
1. User chooses Begin / restore; no session is created merely by visiting the landing page.
2. Existing identity is checked: a staff/email session is never silently replaced with an anonymous client session.
3. Existing anonymous identity is verified using getUser; otherwise signInAnonymously creates a login-free identity.
4. Only active database services and configured category mappings are loaded.
5. Restore an owned active ticket, or the owned prior request referenced by the saved token, before showing a new form.
6. Validate client input and normalize common Philippine mobile-number formatting; database validation remains authoritative.
7. Persist a random request UUID in localStorage BEFORE the creation RPC; retries reuse that token. Storage failure blocks submission.
8. Call create_intake_ticket as the actual browser user. No service-role key, client-supplied owner, staff approval, ticket number, or status is accepted from the form.
9. Show the returned private ticket, requested analyses, category/count, original numbering date, urgency-review state, and relevant preparation reminders.
10. Manual refresh reads only the signed-in owner's specific ticket. No cross-client queue fetches.

Clearing a terminal ticket removes only the local request reference; it does not delete the database record or sign out. Active ticket uniqueness and creation retries are enforced by the database. NO_SHOW clients are advised to ask staff about requeue before another visit. Clearing browser storage can lose identity; do not claim token-only recovery or cross-device access.

## Preparation rules
Use only supplied sample-size and water-label/holding-time instructions. Six-hour sterile-container reminders apply to water microbiological analyses only. Mixed chemical/micro quantities are shown separately; do not infer combined volumes, storage temperatures, or auto-reject samples. Physical-label address instructions do not add an address field to the app.

## Pending / release gates
- App environment connection and hosted anonymous Auth configuration/verification.
- Approved complete service seeds, food/Feeds matrix restrictions, and package overlap rules. Demo services are never used as live seeds.
- Approved privacy notice, retention, schedule/cutoff, and abuse protection.
- Full real Auth/HTTP/mobile tests, multi-connection concurrency, recovery under network failures, and cross-device isolation.
- Realtime revalidation, sound/vibration, Wake Lock, and acknowledgment are now implemented in code (see realtime-alerts.md); hosted publication and real-device verification remain pending. Private queue position and heuristic estimates were subsequently implemented; see queue-estimates.md. Their hosted migration remains pending.
- Manual refresh remains available alongside prepared visible-tab Realtime/fallback synchronization. No locked/background-phone notification guarantee.

## Verification
47 automated tests passed (embedded SQL/RLS/workflow, Auth action mocks, client validation, token storage, preparation rules, and anonymous-session boundaries). Production build, types, and lint passed. HTTP smoke checks verified `/`, `/demo`, and the protected `/staff` redirect. Interactive browser/device end-to-end testing has not been performed in this workspace.
