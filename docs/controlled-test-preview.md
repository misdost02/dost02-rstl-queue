# Controlled synthetic test preview

The feature branch preview alone has `QUEUE_TEST_CHECK_IN=true` and the approved
DOST02-RSTL public Supabase connection. Next config only emits an enabled client
gate when VERCEL_ENV is exactly preview and the opt-in is exactly true. Production
and local builds remain closed even if the server opt-in is accidentally set.
Do not set NEXT_PUBLIC_QUEUE_TEST_CHECK_IN manually; it is generated at build time.

Vercel project: dost02-rstl-queue, prj_CgiguIpw3no288fUATWT6n9rQDKw.
Existing Vercel Authentication protection (all_except_custom_domains) is retained.
Testers must have authorized preview access in each browser/device. Do not disable
protection to work around a login screen. Use the immutable preview URL reported
by Vercel, not the public production URL. No production promotion is needed.

This is NOT an isolated database. It shares DOST02-RSTL with the public deployment.
Opening database intake also permits API callers that meet existing database
policies; hiding the public form and protecting the preview are not API isolation.
Only open a short operator-attended synthetic test window. No real PII/samples.

## Preparation versus execution

Preview preparation does not create services, Auth users, tickets or sessions and
does not enable database intake. AI remains off. The form can be inspected, but
ticket submission will fail while database intake/session/services are unprepared.

Before opening: check current database state, record existing counts/IDs, agree
fixture services and categories, record newly created service/category IDs, and
ensure cleanup can run immediately. Do not use demo prices as an approved catalog.
Open the operating session and database gate only when the operator is ready.

Use separate profiles/devices for A and B (not shared tabs or incognito windows
sharing the same private profile); keep staff in its own browser. Record generated
ticket/user IDs. Verify owner isolation, actual Realtime updates, call/recall/
receive, hold/requeue, refresh/reconnect and physical alerts without real details.

Close intake first, close the session, remove only recorded test ticket/dependent
rows, session, catalog fixtures and test anonymous Auth users. Preserve approved
staff and unrelated data. Recheck intake closed and no current session. Keep a
sanitized check result list, never tokens, passwords or browser storage exports.

To retire the preview UI, set branch-scoped QUEUE_TEST_CHECK_IN=false and rebuild;
old immutable previews remain enabled at UI level, so retain deployment protection
and always disable the database gate after a run. No release acceptance is claimed.

## Completed manual window

After the operator reported testing done, database intake was disabled and the
recorded session closed. Inventory found one synthetic-service ticket in CALLED
state and two events. Removed that ticket, dependent events/analysis requests,
recorded catalog fixture/category links, session, allocated counter, and the
anonymous Auth owner proven by that ticket. Independent postcheck: intake false,
current session null; tickets/sessions/services/categories/events/requests/counters
all zero; approved staff still active. Two other anonymous accounts near the test
window were retained because timing alone does not establish fixture ownership;
exact IDs are in the ignored operator manifest, not this document.

Preview opt-in reset false for future builds. This documentation push rebuilds the
branch preview closed; old immutable previews may still show the form, but the
database gate blocks submissions. No production promotion. One CALLED ticket is
not proof of two-client isolation, Realtime delivery or physical alert acceptance.
