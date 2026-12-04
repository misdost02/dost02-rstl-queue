# Aggregate-only daily operations digest

## Implemented
- Staff-only `POST /api/daily-digest`, no-store responses, verified Auth + explicit active staff membership, and strict same-origin POST validation. No public GET endpoint for metrics.
- `get_daily_digest_metrics()` SQL function returns aggregates only; anonymous/non-staff execution is rejected inside the definer function. No raw client record fetch or service-role key in the application endpoint.
- Per-staff 60-second cooldown stored transactionally in private digest_requests, protecting both direct metrics RPC and application calls across instances. Not a global provider budget: account-wide quotas/gateway limits remain a deployment concern.
- SQL metrics are reconstructed through a numeric/category/date allowlist before optional AI use. Unexpected keys and category extras are discarded; malformed numeric metrics fail closed. No names, phones, organizations, ticket UUIDs, request/session tokens, or staff IDs are forwarded.
- Server-only OpenAI integration is opt-in (`DIGEST_AI_ENABLED=true`, `OPENAI_API_KEY`, explicit `OPENAI_DIGEST_MODEL`). No default model/version is assumed. Prompt requests exactly three bounded bullets; output is rendered as escaped text, never HTML. AI text still requires human review against displayed metrics.
- Provider errors, disabled/unconfigured AI, invalid output, timeout, or unreachable provider return a deterministic three-bullet metrics summary. Metrics/database failure returns an error, not fabricated numbers.
- Staff report button opens a native accessible dialog showing three bullets, metric definitions, key values, category check-ins, report source/date, and timestamp. No report is persisted/exported in this feature.

## Metric definitions (Asia/Manila)
- Day boundaries are midnight local time to next local midnight, expressed as UTC instants in SQL, not database session timezone or UTC date.
- Check-ins and category counts: tickets created today.
- Received clients/samples: tickets currently RECEIVED with completed_at today, including earlier-day carryovers. Sample totals count samples, not requested parameters.
- Average/median wait: today's arrivals with a CALL audit event; earliest CALL per ticket minus original check-in. RECALL does not reset this. Missing call events are excluded and observation count is shown, not interpreted as zero. These are wall-clock elapsed minutes, not business-hour-adjusted waits.
- No-show/held/unresolved: current statuses of today's arrivals; not counts of all historical transitions. Held is included in unresolved. Unresolved is not labeled abandoned.
- Open backlog: all dates in WAITING/CALLED/HOLD.
- Peak check-in hours: all tied local-hour buckets with maximum check-ins; empty list on no arrivals.
- A report requested before day-end is provisional and cannot infer future arrivals or staffing trends. Single Counter is the only approved receiving capacity.

## Deployment status and limitations
The digest migration `20261204123749_daily_digest.sql` is now deployed; see database-deployment.md. The following describes the earlier implementation turn only: No hosted SQL, Auth, keys, deployment, real PII, or AI network requests were changed/made in this turn. App credentials/staff provisioning and other pending migrations still need deliberate deployment/verification. UI displays an unavailable error until the metrics RPC exists.

Outbound AI hosts are not available in this sandbox's network allowlist, so live provider verification was not attempted. The implementation has mocked provider tests only. Hosting must permit the approved provider, and provider/model support, processing terms, transfer/privacy review and operational budget must be approved before enabling AI. Even aggregate small-cell data can reveal operational activity; keep all reports staff-only and review external processing.

Strict origin comparison may need deployment-specific verification behind a reverse proxy. Do not solve an origin mismatch by accepting arbitrary Origin/X-Forwarded-Host values. Proxy/session refresh for `/staff` remains in place; this API writes refreshed cookies through its route client.

## Verification
101 automated tests passed, including SQL staff/anonymous denial, Manila boundary receipts/carryovers, first-call vs recall, category aggregation, distributed cooldown, metric allowlisting, provider disabled/errors/invalid-output fallback, route authorization/origin/cooldown, plus existing queue tests. Lint, TypeScript, and production build passed. Full hosted Auth/HTTP, physical-device and real provider checks remain pending.

## Before release
1. Apply reviewed pending migrations with recorded versions; don't rerun already deployed migrations.
2. Configure a local/test staff account and verify unauthorized requests return 401/403, repeated requests 429, valid requests no-store metrics.
3. Review synthetic day-boundary/zero-arrival/recall/carryover reports with laboratory staff.
4. Test actual provider with aggregate-only payload inspection; keep AI disabled until review is complete.
5. Approve privacy notice/retention, schedule, catalog and remaining production security gates. No automatic record deletion or permanent AI report storage is introduced here.
