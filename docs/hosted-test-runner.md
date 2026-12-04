# Operator-run hosted checks (free Supabase plan)

This runs against the existing Vercel deployment and DOST02-RSTL. It does not
open database intake, seed catalog/tickets, change staff membership, or deploy.
This sandbox cannot reach the required endpoints directly; run it on a trusted
computer with network access. No hosted PASS is claimed until a report is reviewed.

## 1. Prepare

Use Node 22.9+ (or a current supported LTS), Git, and the current working branch:

```sh
git clone https://github.com/misdost02/dost02-rstl-queue.git
cd dost02-rstl-queue
git checkout arena/d05ab579-dost02-rstl-queue
npm ci
```

On macOS/Windows install the browser once:

```sh
npx playwright install chromium
```

Linux uses the already-declared packaged Chromium and bundled libraries. This
minimal Linux browser requires sandbox-disabling launch flags; run only on a
trusted machine. Do not use a shared workstation or production staff browser profile.

Create **`.env.hosted.local`** (ignored by Git). Initial run:

```dotenv
HOSTED_VERIFY_APPROVED=yes
HOSTED_VERIFY_ANONYMOUS=no
```

Then run:

```sh
npm run test:hosted
```

Checks public closed-intake message, unauthenticated staff redirect, foreign-Origin
403, and same-origin unauthenticated digest 401/no login. A Vercel protection/login
page causes failure; do not disable deployment protection or paste bypass secrets
into this document to make a test pass.

## 2. Optional staff browser test

Add the approved staff email/password to that **local file only**:

```dotenv
HOSTED_STAFF_EMAIL=your-approved-staff-email
HOSTED_STAFF_PASSWORD="your-password-entered-locally"
```

Re-run the command. It checks the actual Next.js login form, reception heading,
absence of alert errors, sign-out and protected route redirect. It never clicks
queue action buttons or generates a digest (which might invoke an enabled provider).
Credentials are not written to the report; no trace, screenshot, HAR or browser
storage state is saved. Do not send the environment file/password to the agent.
Delete the local credential lines when done. This tests an ephemeral browser
context; it does not test revocation of existing staff sessions.

## 3. Optional two-client Auth/access probes

Only if you accept creating **two persistent synthetic anonymous Auth users**:

```dotenv
HOSTED_VERIFY_ANONYMOUS=yes
NEXT_PUBLIC_SUPABASE_URL=https://ezisgvhbwabszmutwwek.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-sb_publishable-key
```

Use only the public publishable key. Never supply a secret/service-role key.
The target is pinned to DOST02-RSTL and the Vercel domain; changing targets requires
reviewing the runner, not an arbitrary URL environment override.

The runner creates users through real Auth, checks no staff memberships are
visible, staff digest and nonexistent-ticket estimate RPCs are denied, and each
client can establish a Realtime subscription. It does not create queue tickets
and does not change intake. All credentials/tokens stay in memory.

### Cleanup is required even after failure

Read the generated `.verification/hosted-<run-id>.json`. Each created anonymous
UUID is saved immediately. In **DOST02-RSTL → Authentication → Users**, delete
**only those listed anonymous UUIDs**. Do not delete the approved staff account
or other users. Sign-out does not delete users. If the network response is lost
before a UUID is captured, reconcile anonymous accounts created during the
report's time window in the dashboard before repeating; do not mass-delete users.
Repeated runs create additional users. Confirm cleanup before retrying.

The script deliberately has no admin key and cannot delete Auth users itself.
Do not commit reports or environment files. Share only the report's check names,
PASS/FAIL status and cleanup confirmation; review before sharing anything else.

## Evidence boundaries / remaining tests

- A passing run is not full release acceptance.
- Empty/nonexistent-ticket checks do **not** prove A/B ticket ownership isolation.
- SUBSCRIBED does **not** prove event delivery or absence of foreign-client events.
- Real ticket creation/idempotency, concurrent calls, actual authorized/forbidden
  update delivery and reconnect/refresh require a separate fixture-based test.
- That test must coordinate a short committed database intake window with an
  immediately available operator and cleanup path. Do not open the gate just to
  run this script. Previous rollback-only SQL checks are not a substitute.
- Android/iPhone physical alerts, privacy/retention/catalog/hours approval and
  abuse protection remain separate gates. Public intake and AI stay off.
