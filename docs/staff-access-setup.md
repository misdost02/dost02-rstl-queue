# Staff authentication and workspace integration

## Implemented
- `/staff/login`: server-action email/password sign-in; no self-service staff registration.
- Auth credentials are verified with Supabase Auth; server uses getUser, never unverified browser state.
- Access requires non-anonymous Auth identity plus matching active RECEPTIONIST/ADMIN membership.
- `/staff` and every ticket mutation action repeat authorization. Database RPCs repeat membership checks independently.
- Staff routes refresh session cookies through Next.js proxy; responses use private/no-store caching.
- Protected initial workspace loads up to 100 unresolved tickets across dates and wires action forms to version-checked RPCs.
- No environment credentials: login fails closed, displays setup notice, and collects no passwords.

## Environment setup
Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the chosen application environment, following .env.example. The publishable key is not a staff credential. Do not use a secret/service-role key in browser configuration. This turn did not retrieve keys, configure the running preview with Supabase credentials, or deploy to Vercel.

Use local/test Supabase and synthetic identities before enabling hosted staff access. Preview currently demonstrates the safe unconfigured state, not a successful hosted login.

## Staff provisioning (authorized administrator only)
1. Create/invite the actual staff member through Supabase Auth's secure administrative interface. Use a verified email/password identity, not an anonymous client user. Follow the approved password/invitation process; never send passwords through chat or Git.
2. Copy that user's actual Auth UUID from the dashboard.
3. Through a privileged administrative database connection, add the UUID to staff_members with RECEPTIONIST or ADMIN and active=true. Review the target identity before making this change. There is intentionally no client-accessible membership-enrollment endpoint.
4. Verify denied access before membership, successful access after membership, and denied access after setting active=false. A valid Auth session alone must not suffice.
5. Use a dedicated staff browser profile/device; staff login replaces any existing anonymous client session in the same browser.

No accounts or memberships were created in this turn.

## Operations and remaining work
- The subsequent console stage adds requested-analysis details, ticking durations, per-section pagination, and Realtime-triggered refresh with a 15-second fallback. See staff-console.md for current implementation and acceptance gates.
- Database operating session must be open for staff mutations. Opening/closing controls are not exposed yet; intake enabling is NOT part of login. Do not enable public intake merely to test sign-in.
- Client bootstrap/form and mobile alert code were added in subsequent stages. Staff-assisted creation UI is now implemented; actual integration verification remains pending.
- Supabase Auth provides provider-side auth limits; validate deployed sign-in abuse protection/CAPTCHA and any gateway throttling before public production exposure. No in-memory limiter is claimed as distributed protection.
- Server actions use Next.js same-origin protections; no arbitrary return URL or preview-wide server-action origin wildcard was added. Validate trusted production/preview proxy origins during deployment.
- Test token expiration, revoked staff, network failure, cookie refresh, sign-out, and two-user isolation with real Auth before release.

## Verification this turn
- 34 automated tests: SQL/RLS/workflows, pure membership/input rules, and mocked staff action boundaries. Mocked Auth transport tests are not real hosted end-to-end tests.
- Lint, types, and production build passed.
- Production HTTP smoke: unauthenticated/unconfigured `/staff` redirects to `/staff/login` with private/no-store; login renders setup notice without password form.
