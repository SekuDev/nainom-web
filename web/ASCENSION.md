# Ascension

Integrated local-first release. Phase 1: dashboard, shortcuts, layout, search, medicine collection/package fields, duplicate schedules, expenses and planner. Phase 2: local camera, image adjustments, optional experimental native OCR, package text candidates, official links, bookmarks, education. Phase 3: passphrase rotation, idle lock options, background concealment, backup verification and full extension backup. Phase 4: local example measurements, appointment and care-task profiles, report and calendar export, explicit notification test. Phase 5: diagnostics, bounded lists, existing offline shell and added unit/browser regression coverage. All data uses the existing workspace and optional CareVault; no separate plaintext store. Existing patient-data restriction remains. No claim of automatic product identification, complete OCR compatibility, clinical review, connected reminders, public accounts, cloud sync or caregiver sharing. Pending CI and physical device validation.

Follow-up: correct full expiry candidates, custom calendar and clock alongside native fallback, camera lifecycle safety, and skip weekly calculations on focused Home. Regression tests for date parsing and custom date selection.

Added categorized example care notes, linked schedule version view, selective encrypted exports, saved-label metadata comparison, backup and passphrase activity, and lightweight device-adaptive light sweep. See ASCENSION_100.md for exact feature statuses.

Final experience refinement: explicit custom day intervals (1–90 days), origin-linked medicine dialog transitions, accent-aware glass material, original illustrated English/Filipino tutorials, Kap local feature search and measured synchronous-render diagnostics. Existing native controls, accessible motion options and core safeguards retained. New recurrence and care-note browser tests added.

Care agenda: a local dashboard and paginated review of upcoming/past appointment, refill, expiry and example care-task dates. Temporary session-only hiding for one hour; no changes to schedule, no background delivery or medication alarm. Tests cover due-date selection and hide/reveal. Baseline run 49261650911 passed; this follow-up requires CI.

Refinement: selectable print summaries with category counts and bounded date range for measurements and care notes; no sensitive categories included by default. Health journal lists load older entries in groups of 40 instead of silently omitting records beyond the first 100. No actual patient data or sharing enabled.

Planner refinement: paginated appointment, refill, expense and stock history lists load 40 entries initially and reveal all saved entries on demand; preserve recent selectable report and health-journal changes. 125-expense browser regression added. Pending CI.

Package follow-up: individual package reference records, explicit lot, expiry and counted units, editing and removal, encrypted workspace/backup validation, preservation across schedule revisions, independent stock counter. Added persistence and schema tests. No clinical or sharing gates lifted.

## Screenshot-led Atelier refinement
Reviewed ten owner-provided Android screenshots: repeated dark headers, identical tiles, native collection selector, low schedule visibility, empty states and long settings. Compact editorial header, prioritized schedule and journal shortcuts, lighter differentiated tool tiles, custom-styled native collection filter, compact empty states, unified settings glyphs, bounded medicine browse with no nested scroll, explicit unencrypted export label. Existing data model, medical/privacy restrictions, navigation IDs and motion system remain unchanged. Automated layout checks at 320/390/768/1280 and browse pagination added; physical device and deployment verification pending.

## Recorded-device refinement
Reviewed owner 43-second Android recording. Existing Atelier CI passed. At ~24s transient mixed theme surfaces; ~30s native file input and poorly aligned Lens form; ~38–40s long medicine label scroll hides heading and overlapping sticky actions. Added atomic theme color switching, dedicated label reading viewport with persistent header and single source footer, moved secondary actions into reading area, branded accessible photo chooser, camera preview inside Lens stage, disabled image tools when no image is available, clear image adjustments on selection, consistent stacked form fields. No changes to medical content, permissions, storage or clinical restrictions. Added long-label and Lens regression assertions. Physical-device verification remains necessary.

## Apex release
Device-video-led design and utility upgrade. See APEX_1000.md for the 1,000-candidate engineering backlog (not 1,000 implemented features). Added visible calendar rail, interactive journal dates, cabinet counts, directory initial filter and reset, label passage search and scroll progress, settings category index, refined glass and surfaces, lighter transitions, cohesive forms, and updated release tour. No new data schema, dependencies, medical interpretation or patient-data permissions. Verify CI and physical phone before claiming release readiness.
