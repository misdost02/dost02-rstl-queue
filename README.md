# DOST02-RSTL Sample Intake Queue

Mobile-first laboratory intake application. Currently at **Step 2: application scaffold**; live check-in and staff authentication are deliberately unavailable. No production Supabase changes have been applied.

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
- Supabase browser/server factories are prepared but unused. Auth cookie refresh, anonymous sign-in, staff membership enforcement, RLS, migrations, and Realtime are not implemented yet. `/staff` redirects to a non-interactive login placeholder, not a working protected console.
- Operating schedule, privacy notice/retention approval, and remaining catalog rules are pending.
- Local Supabase CLI/configuration and database tests belong to Step 3 and have not yet been set up.

See [development roadmap](docs/development-plan.md), [laboratory configuration](docs/laboratory-configuration.md), [service catalog](docs/service-catalog.md), and [preparation requirements](docs/sample-preparation.md). Privacy drafts are not approved for production.

## Database foundation (Step 3 in progress)
See [database setup and verification](docs/database-foundation.md). A reviewed-before-application migration and embedded PostgreSQL tests are now included. `npm test` runs both configuration and database-foundation tests using synthetic data. The hosted database has only been inspected read-only; the migration has **not** been applied. Full local Supabase requires Docker, unavailable in this sandbox.
