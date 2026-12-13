# Acceptance scheduling (staged, not enabled on hosted environment)

Microbiology accepts Monday–Wednesday; Chemical Monday–Thursday, 08:00–15:00
Asia/Manila, cutoff exclusive. Mixed selections use Microbiology's narrower days.
Implementation maps MICROBIOLOGICAL to Microbiology and the three other existing
analysis families to Chemical. The supplied Chemical/Microbiological Testing Laboratory posters confirm these
assignments; antimicrobial susceptibility tests remain Microbiology. No real service catalog is seeded by this change.

Before 08:00 a request is queued for today's upcoming window if today is eligible;
at 15:00 and later it is queued for the next eligible date. The operator confirmed this early-morning interpretation.

acceptance_date is separate from original queue_date/number/history. Future dates
cannot be called or counted in today's waiting estimates. Older unfinished tickets
keep their position/approved urgency ordering; no after-15:00 restriction is placed
on staff processing. Existing called tickets are not cancelled by a holiday.

Active staff can mark/remove shared holidays for today/future dates, using the same
control-row lock as ticket creation/actions. Adding a holiday rolls uncalled
WAITING/HOLD/NO_SHOW tickets on that date forward. Removing a holiday does not pull
promised dates forward. No additional counter, billing or AI behavior is introduced.

## Rollout order

1. Review schedule/mapping and early-morning interpretation. Keep intake closed.
2. Apply ONLY new migration 20261213120352_acceptance_schedule.sql; never replay
   the five already deployed migrations. Validate on approved environment first.
3. Enable NEXT_PUBLIC_ACCEPTANCE_SCHEDULING=true for protected branch preview and
   rebuild only after schema verification. Default false keeps existing hosted
   staff/client selects compatible with the five-migration database.
4. Run synthetic end-to-end ticket/holiday/cutoff tests before any release.

No hosted migration/settings were changed as part of this implementation.
