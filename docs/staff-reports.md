# Staff queue reports

Generate Reports is the fifth reception navigation tab. Staff choose Daily plus a
native day/month/year date picker, or Monthly plus a native month/year picker.
Supported years: 2000–2099. Generate summary shows totals; PDF, genuine Excel XLSX,
and UTF-8 CSV exports are generated on demand. No AI or external reporting service.

## Meaning

Period inclusion uses **original queue_date (Asia/Manila)**, not acceptance_date,
completed_at or a user's local browser timezone. Both bounds are inclusive. Monthly
end dates account for leap years. Metrics include total tickets, total declared
samples, tickets by each current status, and tickets by sample category (including
Feeds). Category counts are ticket counts, not laboratory analyses or sample counts.
No names, contact information, fees, test results or detailed ticket rows exported.

This is a current-state snapshot of tickets created in the selected period. A
December ticket completed in January will appear in December with its current
RECEIVED status when generated later. This is not an immutable historical activity
report or a received-in-period report. Each download is freshly queried, so it may
differ from a preview if underlying records changed. Empty periods produce zeroes.

## Safeguards and current limit

Every preview/export request revalidates Auth and active staff membership; no service
role key is used, and normal RLS applies. Only status/category/sample_count are read.
Responses are private/no-store and attachments have explicit MIME types. Input dates
and formats are validated. CSV text is escaped and formula-prefix neutralized; XLSX
uses inline string cells (never formulas) and typed numeric counts. Downloaded files
remain on the staff device and require an approved storage/disposal policy.

The initial implementation uses one bounded database response with exact count,
maximum 1,000 tickets per report. If count differs from the returned rows it returns
an explicit error rather than silently truncating. For larger monthly workloads,
use daily reports until a reviewed database aggregate RPC removes this limit. No
new migration or hosted activation was performed for this change.

Validation includes period boundaries, zero counts, CSV escaping, XLSX ZIP/XML and
PDF parsing, mocked route authorization, errors, truncation rejection, and all three
export MIME types. Signed-in hosted export and spreadsheet application testing
remain pending; existing mobile e2e tests do not cover authenticated report UI.
