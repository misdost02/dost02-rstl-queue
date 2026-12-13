# Poster-derived reference catalog

Source: ten user-supplied DOST Region II RSTL posters (image-2.png through
image-11.png), supplied again with explicit instruction to use their categories
and instructions. No externally inferred tests, prices or handling rules added.

`src/lib/intake/catalog.ts` contains 36 selectable tests/packages, reused in the
browser-only demo. `supabase/reference-catalog.sql` provides deterministic UUIDs
for a separate, manually reviewed database import, with EVERY service inactive.
It is not an automatic migration and has not been executed on hosted Supabase.
Existing catalog rows are never overwritten by this script; conflicts abort.

- Chemical water: 9 individual parameters and 3 packages.
- Microbiological water: 4 individual parameters and 4 packages.
- Chemical food/Feeds: 6 parameters.
- Microbiological food/Feeds: 4 parameters.
- Chemical plant extract: one combined flavonoids/saponins/tannins panel, PHP487.50.
- Microbiological plant extract: 5 organism-specific antimicrobial susceptibility
  tests, PHP600 each, Paper Disc Diffusion. These are not phytochemical screening.

Water selections apply to both potable water and wastewater per the operator's
prior decision. Food/Feeds poster entries apply across raw food, processed food,
and Feeds; staff still determine sample suitability (especially Ethanol in Wine).
Package names retain included/excluded parameters; no unstated package method is
invented. PHP values are reference-only, not billing, quotations or payments.

Preparation reminders retain the supplied quantities: chemical/microbiological
water 1000/500mL; solid food/Feeds 350g and liquid 500mL for each lab; plant extract
100/50mL. Microbiological water must use a sterile container and reach the lab
within 6 hours of collection. Water labels require name, address, contact number,
and collection date/time. Staff may advise resubmission if requirements are unmet.
These are physical-label instructions, not new queue address-collection fields.
Scheduling a future date does not extend the six-hour sample requirement.

Public check-in and hosted scheduling remain off. Catalog import and scheduling
migration/activation must be coordinated before a controlled hosted test.
