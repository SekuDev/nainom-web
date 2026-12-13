# Nainom roadmap
## 1.0 RC — Continuum
- Original authored SVG artwork, density-specific Android launcher, adaptive icon, dedicated startup during local initialization, bundled Manrope/Jakarta typefaces, new custom daily dashboard, press and navigation motion.
- Release-mode evaluation APK with development signing. Clinical, security and physical device review remain mandatory.
## Magnum Preview 0.7.0
- 44 named MotionCore effect previews (some approximate, including painter-based demos); real drag/reorder, shared element, bottom sheet, ripple, haptics and navigation indicator demos. Number and status animations integrated into the daily screen. Full production integration and performance/device validation still pending.
- Exact-label openFDA reader with original DailyMed link, source date, documented sections, explicit missing-section states and prominent boxed warnings when returned.
- Manual inventory with quantity, units, refill thresholds, expiry, editing and removal.
- Secure-storage plugin for primary records and notes, with read-back migration of existing plaintext preferences; device verification and audit pending. Native reminder metadata remains separate.
- Multi-time schedule entry, editing existing entries, camera barcode/QR capture (raw code only). Not a medication identity or authenticity checker.
- Approved artwork icon crop shared between launcher and Flutter header/splash; custom Azure theme, section heroes, separate page storage, weekly date strip and dedicated tools.
- Local inventory/refill notes, journal, emergency notes, caregiver contacts, consultation clipboard summary and guest ingredient text comparison. These are not complete inventory automation, caregiver profiles, or clinical screening.
- Flutter UI, schedule and logging, Azure theme, large text/reduced motion, local preferences.
- MotionCore demo lab: press scale, color/corner morph, number pop, icon and text swaps, saved state, checkbox, card tilt approximation, expandable panel, rotation, snackbar. Not all 44 effects.
- KnowledgeCore: on-demand DailyMed SPL label lookup (US), official links, failure/empty handling.
- TimeCore: native permission diagnostics, immediate test notification, opt-in inexact weekly alarms and reboot/time-change rebuild logic. Native delivery and edge cases have not been tested on a physical phone.
- InsightCore: seven-day record overview derived from current schedules, not historical adherence.
- GuideCore: built-in expandable tutorial.
- PrivacyCore: Android backup disabled; storage remains unencrypted.
- SafetyCore: exact text match only; unknown interactions never classified as safe.
- Medication profiles now include strength/form as entered and start/end dates.
## Remaining release gates
- Exact alarm permission/handling where appropriate, robust transactional reconciliation, time-zone/boot/force-stop and physical device tests; do not rely on prototype reminders.
- Structured encrypted storage, reliable transactional writes, migration and data export/deletion.
- Proper medication identity (strength/form/route/brand), Philippine coverage, verified label selection and clinically validated interaction dataset with appropriate licensing, provenance and independent professional review.
- Multiple times within a medicine profile, historical schedule versions, caregiver profiles and explicit consent, inventory, scanning and emergency information.
- Complete 44-effect MotionCore catalog, final logo assets, performance profiling, localization and accessibility testing.
- Regulatory/privacy review and production signing before public release. No real patient data until security and clinical readiness are independently verified.

The app is a prototype; no clinical validation, physical-device reliability verification, encrypted storage or full 44-effect coverage is claimed.

## 1.1 visual integration
Actual screen integrations: cold-start timeline, parallax-like orbit graphics, 3D logo entrance, text/shimmer reveal, reduced-motion bypass, dashboard action entrance, drawn check, status swaps, success toast and haptics after saved records, search clear icon dissolve, reference skeletons and entrances, session favorites, form button validation shake, interactive tutorial. Remaining effects are still catalog previews where not independently integrated. No celebrations for taking medication. Clinical, privacy, alarm reliability and release signing gates remain.

## 1.2
- Six-stage vector assembly and minimal startup. Contextual safety notices instead of the persistent top strip.
- Browse full remote DailyMed name and label indexes through pagination, filters and exact label links; persistent bookmarks, no complete offline index or Philippine registry integration.
- Selected source-linked label rules, no safety clearance and no comprehensive clinical validation. Remaining MotionCore production coverage, caregiver profiles, language support, OCR, signing and physical-device verification remain open.

- Independent sample family profile schedules and dose records (no remote access or family reminders); cabinet filters, expanding add menu, touch tilt and tool transitions. Do not treat these as verified clinical functions.

## 1.3
- Native photo-based OCR, editable text only, no automatic prescription import.
- Separate family notification namespace, opt-in switch, private generic notification content, exact-alarm permission support and approximate fallback. Physical Android testing remains required.

- Filipino UI navigation and selected control strings, offline official-label snapshots with explicit stale notices, optional owner-supplied production signing. Full Filipino clinical translation, complete national registry ingestion and independent security/medical testing remain unresolved.

- Motion: drag reorder of medicine display cards, adaptive duration, completion confetti for the tutorial only, relationship lines for selected pair alerts. Preserve instant warnings and nonanimated input editing.
