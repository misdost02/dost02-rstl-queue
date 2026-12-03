# Queue data retention — decision sheet

DRAFT. No retention duration or automatic deletion policy has been approved. Complete with authorized management/privacy officer before production. Do not enable destructive cleanup based on this draft.

| Data class | Purpose | Decision needed |
| --- | --- | --- |
| Client name, company, contact number | Sample-intake coordination | Approved duration and trigger after final resolution; deletion vs anonymization |
| Ticket category, sample count, requested services, urgency | Intake coordination and operational reporting | Identifiable retention; whether non-identifying aggregates can remain longer |
| WAITING/CALLED/HOLD tickets | Active queue including carryover | Review/escalation interval and eventual resolution rule; no automatic deletion while active |
| NO_SHOW tickets | Queue follow-up and requeue | When considered resolved; approved retention trigger |
| Staff action audit events | Accountability and troubleshooting | Duration, authorized access, and whether staff identity must remain |
| Anonymous Auth accounts, ownership links, session tokens | Private ticket recovery and Realtime authorization | Expiry/cleanup after all owned tickets resolve; coordinate session revocation and database references |
| Browser session/token storage | Restore ticket on same device | Clear-after-resolution behavior, recovery grace period, and shared-device guidance |
| AI digest and aggregate metrics | Operational review | Storage period; aggregation/de-identification criteria and provider request retention |
| Application/error/security logs | Reliability and abuse detection | Minimized fields, duration, access, and redaction rules |
| Backups and processor copies | Recovery | Provider backup lifecycle and how deletions age out of backups |

## Required policy decisions
1. Designate accountable owner and approved disposal operator/process.
2. Choose purpose-based durations; do not assume queue PII needs the same duration as official laboratory testing records.
3. Define what constitutes final resolution, including carryover, HOLD, and NO_SHOW.
4. Specify exceptions for legal holds, complaints, incidents, or applicable recordkeeping obligations.
5. Define deletion/anonymization of related analysis records, events, auth references, exports, and reports without breaking audit integrity.
6. Define access/correction/deletion request handling and applicable exceptions.
7. Validate aggregate anonymity, including small category/day groups; remove identifiers rather than merely hiding UI fields.
8. Specify backup, restoration, and deletion-reapplication procedures.
9. Test cleanup using synthetic data and dry-run counts before production scheduling.
10. Record approval, effective date, notice version, and periodic review date.

## Approval record
- Policy owner: pending
- Authorized reviewer/DPO: pending
- Approved durations and rationale: pending
- Disposal mechanism: pending
- Approval/effective date: pending

## Governing framework
User confirmed Philippine Data Privacy Act of 2012 (RA 10173): https://privacy.gov.ph/data-privacy-act/ . Authorized review should consider applicable implementing rules, NPC issuances, and laboratory/public-sector recordkeeping obligations. No retention duration is established by merely naming this Act; purpose-based durations and applicable obligations remain to be approved.
