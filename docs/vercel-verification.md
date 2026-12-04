# Vercel deployment verification

## Target

- Project: dost02-rstl-queue (`prj_CgiguIpw3no288fUATWT6n9rQDKw`)
- Team: misdost02-7465's projects (`team_cRb9U2dgUmZu3Sn0P8JKhXJB`)
- URL: https://dost02-rstl-queue.vercel.app
- Deployed source: arena/d05ab579-dost02-rstl-queue, commit 1cd1195
- Latest confirmed deployment: dpl_J3Engrp4wYhgu1cWAEQEJyuBHpz6, READY / PROMOTED
- Vercel target is production; this is not authorization for live intake.
- Deployment metadata includes NEXT_PUBLIC_SUPABASE_URL and
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY at build and runtime. Values were not retrieved.
- DIGEST_AI_ENABLED was set false when this project was created.
- No other Vercel projects/deployments were modified.

## Non-mutating deployed-page checks

Fetched the actual deployment, not the local development server:

| Route | Observed result |
| --- | --- |
| / | Displays “Not accepting online check-ins” and directs clients to Counter |
| /staff/login | Renders staff email/password form, not missing-configuration warning |
| /staff | Fetch resolves to /staff/login; no staff console content exposed |
| /demo | Renders synthetic demonstration form with six approved sample labels |

The rendered login form confirms application configuration presence only. It does
NOT prove key validity, the correct Supabase target, successful Auth, RLS, or Realtime.
Page retrieval does not execute browser interactions and is not a physical-device
or browser-network test. No login, anonymous account creation, form submission,
queue session opening, catalog seeding or ticket writes were performed.

## Next gate

Vercel provides an application host, not database isolation. The Supabase Pro
branching restriction remains unresolved. Before tests that create identities or
queue fixtures, obtain approval for either a supported isolated environment or a
specifically scoped shared-project synthetic test plan. Never silently enable
shared intake or treat the default queue-integration branch as isolated.

Staff setup additionally needs designated staff identities and explicit membership
approval. Do not invent staff assignments or ask for passwords in chat.

See supabase-integration.md for hosted acceptance requirements and cleanup rules.
