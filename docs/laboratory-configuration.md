# Laboratory configuration

Status: DRAFT — Step 1 in progress; pending laboratory approval.

## Confirmed scope
- Water, food, Feeds, and plant extract testing. Service posters also list plant extract antimicrobial susceptibility tests; see service-catalog.md.
- No environmental swab intake.
- Client scans entrance QR code, checks in without an interactive login, and receives a private live ticket.
- Protected staff console manages intake and calls clients to configured bays.
- Supabase anonymous Auth for clients and explicit staff membership for staff.
- Store timestamps in UTC; queue dates and daily reports use Asia/Manila.

| Category | Code | Daily prefix | Accepted analyses |
| --- | --- | --- | --- |
| Potable Water | POTABLE_WATER | W | All listed water tests and packages |
| Wastewater | WASTEWATER | W | All listed water tests and packages |
| Raw Food | RAW_FOOD | F | See service-catalog.md; category compatibility pending |
| Processed Food | PROCESSED_FOOD | F | See service-catalog.md; category compatibility pending |
| Feeds | FEEDS | F | Listed food and feeds services; matrix restrictions apply |
| Plant Extract | PLANT_EXTRACT | P | Phytochemical screening: flavonoids, saponins, tannins |

Confirmed: phytochemical screening is one combined panel covering flavonoids, saponins, and tannins for PHP 487.50. Do not offer these as separately priced targets. Current poster fees may be displayed in PHP for reference only. No quotations, billing, or payments are in scope. Water categories share a sequence; food categories share a sequence. Do not enable unconfirmed analysis options. Do not infer offered services from examples in the initial specification.

## Decisions still required
1. Review the transcribed service catalog in service-catalog.md; confirm food/Feeds matrix restrictions, package membership, and any multi-sample fee display rules. All water tests/packages apply to both potable water and wastewater; Feeds inclusion, PHP reference-fee display, and the combined phytochemical panel are approved.
2. Counter count confirmed: ONE intake counter. Use one shared intake queue; no multi-counter selector or parallel-bay wait-time assumptions. Client-facing display label confirmed: **Counter**.
3. Staff review is REQUIRED before priority is granted. Client urgency declaration must not automatically alter queue order. Store declaration separately from staff-approved priority, with reviewer and audit event. Eligibility and ordering among approved urgent tickets remain to be confirmed.
4. Operating days/hours, cutoff, after-hours check-in behavior, and holidays: user will confirm later. Do not assume or enable unrestricted production check-in.
5. Treatment of unfinished tickets at closing remains pending. Confirmed: tickets returned from HOLD or NO_SHOW join the END of the queue, not their original arrival position. Preserve created_at; use a separate queue-entry timestamp updated atomically on requeue. Apply the staff-approved priority rules within queue ordering.
6. Approved category-specific preparation reminders. Do not invent storage temperatures or holding-time rules.
7. Personal-data retention period, deletion/anonymization policy, privacy-notice contact, and approved notice wording.
8. Initial administrator and staff roster. Provision via a secure process later; do not collect passwords or tokens in chat or this document.
9. Confirmed manual fallback: authorized staff can create a ticket on behalf of a client without a phone and call the ticket number verbally. Record staff-assisted origin and creating staff member; do not grant public access or fabricate a client Auth identity. Phone requirement for clients without a contact number remains to be decided.

## Catalog source
Eight service posters supplied by the user are transcribed in service-catalog.md. User confirmed current PHP reference fees can be displayed. Multi-sample calculation basis remains unconfirmed; do not generate quotations or totals based on assumptions. No database changes have been applied.

## Proposed workflow — pending approval
WAITING -> CALLED -> RECEIVED.
Staff can place tickets on HOLD or mark NO_SHOW, and return eligible tickets to the queue under an agreed ordering rule.
Acknowledge-on-phone silences local alerts only; it does not mark samples received.
Recall records a fresh event so CALLED tickets can alert again.
Use atomic actions with audit entries and conflict detection.

## Approval gate
Step 1 is complete only after the service catalog, bay routing, urgency policy, hours/cutoff, unresolved-ticket rules, reminders, privacy/retention, staff provisioning approach, and fallback procedure are approved.

## Additional confirmed queue rules
- Feeds shares the daily F numbering sequence with raw and processed food.
- Single receiving counter display name: Counter.
- Returning HOLD/NO_SHOW tickets retains the ticket number and history but resets queue-entry order to the end. The interaction with previously approved urgency should be confirmed explicitly before implementation.
- Staff-assisted tickets use the same atomic numbering, validation, status transitions, and audit trail as self-service tickets. No client phone alert is expected without an associated client session; use verbal calling.

## Latest Step 1 decisions (supersede pending items above)
- Unfinished tickets carry over to the next operating day; do not automatically mark them no-show, close them, or issue a replacement number. Preserve identity, history, and original numbering date. Display the original service date with carried-over tickets to distinguish repeated daily numbers. Carryover ordering and treatment of CALLED/HOLD states at reopening need confirmation.
- Authorized staff may leave contact_phone blank for staff-assisted clients without a contact number. Store NULL, never a fabricated placeholder. Self-service contact_phone remains required unless subsequently changed. Supersedes the initial unconditional NOT NULL requirement.
- The laboratory has no approved privacy notice or client-contact retention period. Neither is approved by default. Draft them for authorized laboratory/privacy-officer review before production collection; do not invent a legal basis, retention duration, or compliance claim. Development/testing should use synthetic personal data until approval.
- User supplied sample size and preparation posters image-10.png and image-11.png; see sample-preparation.md for transcription and display rules.

## Carryover ordering and privacy drafting update
- Confirmed: yesterday's waiting tickets precede new arrivals, subject to staff-approved urgency. Use queue-entry ordering across days, not only today's created_at records. Tickets explicitly requeued from HOLD/NO_SHOW still join the end under the approved requeue rule.
- Reopening status handling is NOT approved yet. Proposed for discussion: outstanding CALLED tickets return to WAITING at reopening, HOLD remains HOLD, WAITING remains WAITING, RECEIVED/NO_SHOW remain unchanged. Resetting must stop stale called alerts via authoritative state reconciliation, retain historical call events/timestamps, and require a fresh explicit call to alert again. Do not silently implement this proposal.
- User requested privacy drafts. See privacy-notice-draft.md and retention-policy-decisions.md. Both require authorized review; no lawful basis or retention period is approved.

## Approved reopening behavior
User approved the proposed status behavior, superseding the earlier pending proposal:
- WAITING remains WAITING, retaining existing queue-entry order across operating days subject to approved priority.
- CALLED returns to WAITING at reopening, retaining queue position, ticket number, original numbering date, and call history. This is not an end-of-queue requeue. Staff must explicitly call again for a fresh alert.
- HOLD stays HOLD until staff explicitly return it to the end of the queue.
- RECEIVED remains completed; NO_SHOW remains no-show unless explicitly returned to the end of the queue.
- Reopening must be atomic, audited, and idempotent; repeated or concurrent reopening actions must not reset tickets called during the newly opened session. Use an operating-session boundary rather than a blanket CALLED update. Clients reconcile authoritative state and stop stale alerts.
- Reopening mechanism/timing remains pending (manual staff action was proposed; operating schedule is not yet confirmed).

## Governing privacy framework
User confirmed applicability of the Philippine Data Privacy Act of 2012, Republic Act No. 10173.
User-provided reference: https://privacy.gov.ph/data-privacy-act/
This identifies the governing framework; it does not approve the draft notice, select a processing lawful basis, or establish a retention period. Authorized management/privacy-officer review remains required before production use with real client data.
