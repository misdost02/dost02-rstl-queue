# DOST02-RSTL Sample Intake Queue

Mobile-first laboratory intake application. Currently implementing **Step 4: secure queue operations**; live check-in remains disabled. Staff authentication and an initial protected workspace are implemented but require environment configuration and approved staff provisioning. The database foundation and workflow migrations have been applied to DOST02-RSTL, with database-level intake disabled.

## Local development
Requires Node.js 22.12+ and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

The scaffold renders without credentials. Configure a local or dedicated test Supabase instance before later backend integration; never use real client data during this phase. Environment values must not be committed. Browser code uses only the publishable key; secrets belong only in server-only code.

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs the same checks. `npm start` serves the production build on all interfaces. Preview hosts under *.e2b.app are permitted in development.

## Scope and status
- Six categories: potable water, wastewater, raw food, processed food, Feeds, plant extract.
- Single Counter; staff-reviewed urgency; daily W/F/P sequences; approved carryover rules.
- Queue-only: reference fees, no quotations, billing, or payments.
- Staff login, cookie refresh, server-side membership guards, and initial action forms are implemented. Without environment configuration, `/staff` redirects to a setup notice; no credentials are collected. Client anonymous-session bootstrap, form, recovery, and manual ticket refresh are prepared behind disabled intake gates. Ticket-specific Realtime/visible-tab fallback and device alert code are prepared; hosted publication and actual device verification remain pending. See docs/staff-access-setup.md.
- Operating schedule, privacy notice/retention approval, and remaining catalog rules are pending.
- Local Supabase CLI configuration and embedded PostgreSQL tests are included; full local stack verification still requires Docker.

See [development roadmap](docs/development-plan.md), [laboratory configuration](docs/laboratory-configuration.md), [service catalog](docs/service-catalog.md), and [preparation requirements](docs/sample-preparation.md). Privacy drafts are not approved for production.

## Database foundation (Step 3 in progress)
See [database setup and verification](docs/database-foundation.md). Version-controlled migrations and embedded PostgreSQL tests are included. `npm test` runs both configuration and database-foundation tests using synthetic data. The foundation and workflow migrations have now been applied to the hosted database; see [deployment status](docs/database-deployment.md). Full local Supabase requires Docker, unavailable in this sandbox.

## Staff access
See [staff authentication setup and limitations](docs/staff-access-setup.md). No staff accounts are auto-created, and login never enables public intake.

## Client demo and check-in
Open `/demo` to try the synthetic check-in form and ticket. Nothing is sent to Supabase or persisted. Enable sound in the demo to try a called-ticket chime/vibration and best-effort Wake Lock. The real flow remains disabled; see [client implementation and release gates](docs/client-check-in.md).

## Ticket alerts
See [Realtime and device-alert implementation and verification gates](docs/realtime-alerts.md). The newest publication migration is prepared but not applied remotely. Browser alerts cannot guarantee delivery while locked/backgrounded.

## Reception console
Protected staff workspace now includes separate paginated queue sections, requested-analysis details, elapsed timers, Realtime-triggered refresh with polling fallback, and staff-assisted creation. See [console setup/status and acceptance checklist](docs/staff-console.md). Hosted intake remains disabled; no credentials or staff accounts are auto-provisioned.

## Private wait estimates
Digital tickets now have owner-only position/estimate integration; `/demo` shows explicitly illustrative values. See [calculation, privacy boundaries, and deployment status](docs/queue-estimates.md). The estimate RPC migration remains unapplied remotely; no real queue data is fabricated as a fallback.

## Daily operations digest
Staff dashboard includes a Generate End-of-Day Report dialog backed by staff-only aggregates and optional server-only AI. AI is off by default and has a deterministic fallback. The digest migration is prepared but not deployed. See [metrics definitions, setup and verification limits](docs/daily-digest.md).

## Security and acceptance verification
Run `npm run verify` (Node 22.17+, non-root Linux x64) for lint, types, 101 unit/SQL tests, 12 isolated real-PostgreSQL concurrency scenarios, build and 4 mobile Chromium browser tests. Then run `npm audit --audit-level=moderate`. No hosted connection is accepted by the concurrency runner. See [evidence and remaining release gates](docs/acceptance-verification.md); passing local tests is **not** hosted Auth/Realtime or physical-device sign-off.
