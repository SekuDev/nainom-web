# Nainom — Web master plan
Decision: web-first PWA, visible name Nainom only. Tagline: Your daily dose of care. Keep the original Android repository SekuDev/nainom and its historical documentation intact. This is a living scope and acceptance contract, not a release claim.

## Product standard
Pitaka is the minimum quality reference, not a visual template. Draw engineering lessons from Adrian Abelarde's publicly documented work (original identity, tactile feedback, character rigging, purposeful physical motion, custom rendering, measured performance); do not copy assets or private code. Creative, complex, modern, immersive, visually rich, artistically original, functionally intuitive. No generic dashboard, gratuitous animation, deceptive features, version labels in user-facing branding, or em dashes in application copy. Clear urgent information, stable navigation without white flashes, fast touch, no input interference, reduced motion, readable contrast, scalable text, keyboard and screen reader access. Zero-budget prototype: no paid services without owner approval. Every major update must improve a meaningful workflow and include evidence.

## Architecture
- GitHub source and Actions CI; SekuDev/nainom retains Android; SekuDev/nainom-web main is the dedicated fictional-data preview branch. Initial Cloudflare Pages project is fictional-data preview only. Later separate a release branch from development, gate production on tested commits and protect it, use branch previews; do not automatically ship untested clinical changes.
- Cloudflare Pages Git integration: repo SekuDev/nainom-web, branch main, framework None, root default, build node web/build.mjs, output web-dist, NODE_VERSION=22. Disable unrelated APK branch previews. Netlify not required. HTTPS and same origin for PWA updates/data.
- Supabase separate Nainom project, free tier only if quota permits; auth, Postgres, private storage, RLS, migrations, optional sync. No real data yet. Browser gets only project URL and publishable key after policies are tested. No secret/service-role key in frontend or Git. No mixing with Pitaka. Keep cloud optional, offline-first, least privilege, no implicit family sharing.
- Existing custom CSS/SVG/JS foundation stays until measured need; evaluate TypeScript, Vite, Tailwind for tokens/layout (not template design), Motion/GSAP with licensing review, Canvas/WebGL/Three.js, WebGPU progressive enhancement, CSS Houdini/View Transitions with fallbacks, workers, local OCR, IndexedDB, Web Crypto. Prefer smallest viable dependency; pin versions, test licensing, bundle cost and graceful fallback. Never claim all tools integrated.
- UpdateCore content hash across shipped assets, pre-cache release, safe activation, Later/Update now, manual and visible periodic checks; no forced reload during edits, preserve saved data, rollback and compatibility testing. No promise of closed-app push delivery. Add tested changelog, release health checks and compatible schema migrations.

## Product map (planned unless current source confirms otherwise)
Today: living timeline, date navigator, multiple daily times, record taken/skipped/missed/not recorded with explicit user actions and corrections, historical schedule versions, neutral progress, daily and calendar overview. No adherence gamification or auto-dose.
Cabinet: medication identity (generic/brand/ingredient, strength, form, route), user-entered instructions, recurrence, end dates, custom interval, weekly, variable clinician-provided regimen record, inventory and refill thresholds/expiry, archived records, search and filters, appearance illustrations never identify drugs.
Knowledge: exact identity label finder, DailyMed US labels with source/date/jurisdiction, Philippine FDA verification links and licensed sources, synonyms and ingredient search, offline snapshots with age, section navigation, preserved boxed warnings, original label links, clear unknowns. Do not republish unsupported guidance.
Safety: reviewed ingredient matching and source-linked alerts, allergy history, duplicate ingredient awareness and clinician consultation summaries; no unmatched-is-safe, no invented interactions, no autonomous dosing or PRN calculator. Comprehensive screening requires licensed dataset, validation and clinical review. Urgent paths must be immediate, not animated.
Journal and health: notes, symptom and vitals logs, labs, visits, vaccines, allergies, documents, trends with units and provenance, clinician export. Do not infer diagnosis from numbers. Private documents require verified protection, explicit consent and retention controls.
Family: isolated profiles, caregiver invitation/role/consent/revocation, per-profile logs, privacy boundaries and separate notification preferences; sample profiles before real sharing.
TimeCore: in-app reminders and schedule calendar export; evaluate web push with opt-in, generic notification text and delivery diagnostics. Closed-app background and exact timing cannot be guaranteed; never sole medication reminder.
Vision: local barcode and OCR, review every extracted field, confidence and source checks; barcode or appearance alone cannot identify medicine.
Kap: original capsule-inspired dimensional shell, articulated limbs/eyes, personality via nonclinical guidance, interactive onboarding, help on each tool, gesture and gaze with fallback, suspend offscreen; not a doctor or adherence game.
Personalization: original coherent material and typography system, palettes, atmosphere, accessibility, English and Filipino UI, medically reviewed translations only, theme combinations not feature counts.
Privacy and recovery: IndexedDB versioned schema, transactional data, explicit consent, account deletion/export, reviewed encryption and key management, no raw health telemetry or real health data before privacy/security review, tested backup/restore and sync conflict strategy.
Landing/install: original responsive landing, Nainom-only branding, PWA icons/manifest/install instructions, offline status and privacy disclosure, demo isolated from any eventual real mode.

## Reusable cores
MotionCore (carry forward 44 Android previews, prior motion inspiration, catalog and 1,000-item proposal register as candidates, not claims); DesignCore/IdentityCore/ThemeCore; FluidCore/ShaderCore/VisualCore/SpatialCore/ProceduralCore/SceneCore; TouchCore/GestureCore/PhysicsCore/CharacterCore; PerformanceCore/AdaptiveCore/AccessibilityCore; GuideCore/LocalizationCore; OfflineCore/PrivacyCore/RecoveryCore/SyncCore; KnowledgeCore/SafetyCore/TimeCore/InsightCore/VisionCore; UpdateCore/QualityCore. Optional audio/haptics only with supported APIs, user control, nonclinical usage and silent fallback. Name, implementation, live use, tests and unresolved gaps for each core.

## Gates and phases
0. Rebuild stabilization: fix browser regressions, run Chromium and update lifecycle tests, screenshot and owner mobile acceptance. Current preview remains unverified; no clinical release.
1. Deploy fictional preview on Cloudflare, test install/offline/update on actual phone, complete brand and interaction prototypes. Owner signs off screen design, not just screenshots or feature count.
2. Visual/engineering foundation: reusable tokens, typed modular architecture as justified, MotionCore and Kap, input/scroll/nav stress, device-adaptive rendering, no blank frames, 60 FPS target on representative devices (not guarantee), accessibility tests and bundle budgets.
3. Medication workflow parity: schedule versions, multiple times/recurrence, cabinet, history, inventory, reports, safe local data migrations, golden tests for time zones/DST/month rollover. User-entered regimens only.
4. Data infrastructure: Supabase test project, auth, RLS deny-by-default across all exposed tables and private buckets, cross-user tests, migrations, offline/sync conflict resolution, consent, export/delete, restore. No real health data.
5. Source intelligence and care workspace: reliable exact-label sources, knowledge search, safety evidence gaps, journal/health, profiles, scanner and optional reminders. Clinical and privacy gates remain.
6. Refinement: full appearance studio, richer original artwork/character, localization, device profiling, visual regression and graceful degradation. Audit all legacy 1,000 proposals individually and retain only relevant web ideas.
7. Release gates: green CI, actual phone/tablet/desktop acceptance, offline/update/rollback/recovery tests, independent security and clinical review, local privacy/regulatory review and incident plan. Only then consider real health data and public clinical usage. If free-tier constraints make safe hosting impractical, stop at fictional preview rather than compromise.

## Operating loop
Design → build in batches → review source and tests → deploy preview → owner tests on device → fix → acceptance → controlled release. Use feature register with proposed / implemented / verified / blocked. Record tradeoffs and real evidence; no fake counts or guarantees. No paid integration without permission. Keep the brand Nainom.

## Plain-language interface standard
Use familiar task names: Today, Medicines, Journal, Explore, Settings. Prefer clear labels and direct action verbs over decorative numbering, technical jargon, or metaphorical navigation. Keep the visual system rich; simplify words, not design. Retain explicit fictional-data, safety, privacy and reminder limitations. Number only genuine instructions or counts. Apply to all new screens and copy.

## Connected preview milestone
Public label finder uses openFDA metadata with DailyMed links, not clinical recommendations. Admin-created test accounts only; tokens held in memory. Manual version-checked sync of appearance and three fixed fictional demo booleans only. Real schedules, free text, notes and health data stay local. Before widening access verify RLS with two separate test users, session/logout behavior and source availability on physical devices. No paid infrastructure or unverified medical features.

## Medicine guide and account entry
Browse 85 generic-name shortcuts; search current US labels by name and choose exact product. Display source sections without AI summaries, keep boxed warnings and link original label; missing sections are not safety clearance. Add only a sample name to the local editor, never infer a dose or schedule. Login sheet accessible from header and Settings, optional local access. Consolidate preview limitations but retain an explicit test-only notice and About details; no real patient data or clinical claims. Public signup remains disabled until separately validated.

## Home and GlassCore
Today prioritizes dose progress, next unmarked sample dose, schedule and add actions. Calendar/filters are optional; Kap and guide in Explore, history map in Journal, account/settings optional. GlassCore uses translucent navigation surfaces, a sliding selection lens and spring-like press response, opaque content, solid fallback and reduced motion/contrast/transparency support. Inspired by Apple's published Liquid Glass principles, not native Apple APIs. No extra infrastructure cost. Verify physical device performance.

## Navigation regression and GlassCore refinement
Navigation must be synchronous and independent of motion. Test every tab, history, normal and reduced motion, and solid mode. GlassCore adds layered specular edges, responsive light, raised sliding lens and stable pointer targets. Keep startup recovery available and preserve local records. Verify CI before declaring a release tested.

## Settings and practical management
Settings uses compact grouped rows with clear labels and segmented controls, not unequal card columns. Medicine stock is manually counted, optional, sample-only and never inferred from recorded doses; low-stock thresholds are user-set. Ended schedule filtering preserves past records. Journal displays seven-day scheduled vs recorded sample doses, not medical adherence judgments. Keep advanced features off Today. No additional paid services.

## Atelier visual release
Unify app and landing through porcelain, indigo instrument surfaces, jade completion signals, custom vector controls, differentiated screen compositions, refined optical navigation and bounded MotionCore animations. Home retains essential actions; Settings stays compact. Route state remains synchronous and independent of motion, no content fades or blocking transition overlays. Motion respects user and system settings. Capture each screen at four widths and verify dark mode, offline and update flows. No external font, renderer, API, account, or paid dependency introduced.

## Major release candidate
Measured glass lens uses actual tab offset and width, responds to layout changes, and never intercepts taps. Optional touch sounds (local synthesized tones) and vibration default off; hold feedback is bounded and never triggers repeated actions. Flexible one-time, weekday and 14-day schedules; upcoming date preview. Stock planning adds explicit refill/expiry dates; Journal search and period filters. Remove persistent header banner, retain clear first-use consent, landing and About limitations and medication-specific warnings. No claim of production clinical readiness; no real health records or reminder reliance. Existing records remain compatible. Verify CI, device audio/haptics and deployment before sign-off.

### Release reliability pass
Guard the next-dose shortcut from rapid duplicate taps, roll Today over at midnight without changing deliberately selected history, preserve filters only while exposed, and provide an explicitly requested local JSON export (not an encrypted backup or restore system). Successful local mutations use distinct feedback; audio resumes only following gestures and expires promptly. No real patient data, no paid services.

## Milestone celebration
Owner reports external review permitting a guide and organizational aid. Approval papers, issuing organizations, exact scope, covered version and conditions have not been inspected; do not publish approval claims or logos until documented and verified. Retain practice-only data limits, existing reminder limitations and source-based medication warnings. Add a branded welcome animation and optional release tour with direct feature shortcuts, keeping reduced-motion support and no forced interruption for returning users. No database or paid-service changes.

## Care 100
See CARE_100.md for 100 prioritized ideas and source implementation status. Public medicine education may use real product names, not personal records. Added Philippine verification guidance, patient source directory, bilingual temporary appointment questions, glossary, label section shortcuts and source link copying. Existing practice record restrictions remain pending documented scope and privacy review. No clinical or regulatory approval claim.

## Trust and UpdateCore
See TRUST_UPDATE_PLAN.md. Cleaner terminology does not imply medical approval or protected personal data storage. Update progress is verified lifecycle milestones, not fabricated download percentages.

## CinemaCore landing
First browser visit: full-screen black question, word reveal, Yes/No. Yes plays an orbital brand arrival and staged landing entrance. No shows Pity. then a black reconsideration screen. Skip and Escape always available; footer replay; once per tab session; direct anchors and installed app bypass. Optional synthesized audio defaults off, no autoplay. Normal page remains available if script or dialog unsupported. Reduced motion bypasses heavy effects. Existing installation and offline cache behavior preserved. Feature showcase, Filipino origin story, official source references, FAQs and final installation action. No new medical claims or personal-data processing. No dependencies or hosting changes. Browser tests cover both branches, skip, replay, keyboard, mobile/desktop, offline and install gate.

## CinemaCore continuous experience
No visible intro skip button. Yes/No, Escape accessibility, failure watchdog, reduced motion and existing direct-install routing preserved. Shared system typography; scroll chapter motion, progress rail, source chapter, animated installation progress, distinct feature scenes; cinematic app header, dark optical surfaces, softer reading areas, coordinated controls and dialogs, black startup, synchronous routes with short interruptible visible-block motion. Preserve medicine warnings, storage limits and all functional controls. No new services or fees. Browser tests at four sizes and offline/update regression.

## Cinematic continuity and native control replacement
Yes plays three acts over 4.9 seconds, then a longer curtain and landing reveal. Reduced motion retains brief static branding. Installed app cold launch runs about 3 seconds with exit fade and interface entrance; session reloads bypass. Custom accessible inline Repeat and Journal Period controls retain native select values for existing logic. No changes to dose calculations, medical guidance, personal-data restrictions or storage keys. Dark optical panels, larger progress instrument, editorial collection headers and bespoke controls across app. Tests cover visible cinematic acts, custom picker and existing navigation/offline behavior.

## Manual cinema pacing
All three affirmative scenes advance only by Next / Enter Nainom, including reduced-motion mode. Align art and text to the same responsive scene rectangle; SVG outlines preserve aspect ratio and never affect layout. Fixed two-line typography and added fit/pacing regression checks. Previous browser regression: custom repeat trigger timed out; move enhancement binding before other app initialization and render fallback-ready picker markup in the HTML. Native selects retain form values and remain visible without enhancement. No schema, data, or infrastructure changes.

## Startup resilience hotfix
Owner reported startup recovery on Android despite green CI. Native matchMedia receiver was not exercised by earlier tests; bind it correctly, fail closed for animation and isolate optional visual enhancements. Preserve native controls on enhancement errors. Recovery hides splash, offers retry and non-sensitive error category, and has a bounded import watchdog. Native browser media detection now tested with only navigator.standalone simulated; failed module fetch checks recovery and storage preservation. Root cause on physical device not confirmed until retest. No changes to record schema, keys, or medical logic.

## Flow navigation
Replace independent card staggers with one cohesive incoming surface: 115 ms outgoing soften for direct tab taps, immediate route commit at handoff, 490 ms reveal and 520 ms non-interactive light sweep. Persistent navigation lens moves with the committed route; equal tab typography removes weight-related reflow. Latest tap wins, active-tab tap cancels pending navigation, content interaction cancels uncommitted intent; internal shortcuts and reduced motion retain synchronous routes. No clones, artificial loading or new dependencies. Regression coverage: rapid taps, cancelled route, browser history, motion preference, alignment, record persistence and startup. Physical device motion performance remains to be checked.

## Flow 2 cinematic interface transitions
Stronger 165 ms departure and 640 ms continuous directional arrival, with independent 680 ms optical beam, heading reveal and measured glass lens. Native history.pushState for tab intent avoids browser anchor scroll; back/forward remain supported. Dialogs use one 410 ms entrance instead of overlapping CSS and JS motion; custom pickers use a 340 ms reveal. Reduce touch scaling and preserve stable controls. Motion cancels on hidden document, viewport change and reduced-motion preference; no changes to medical data or storage. Tests check bounded timing, real surface and sweep animations, route history, rapid switching, motion off and previous regression suite. Device performance remains unverified.

## Foundation batch 1
Multiple daily times, last scheduled date, supply overview, reading mode, local package photo inspection, encrypted backup/restore. Preserve legacy primary record IDs and use separate time-specific IDs for additional slots. Review scheduling migration, privacy and backup format; no medical recommendations or changes to data handling restrictions. No additional dependencies. CI and physical testing required.

Foundation follow-up: ended schedule consistency, local optional barcode reading, printable bilingual care questions, new Kap guides, end-to-end encrypted backup tests. Pending: protected live storage, account architecture, reviewed medicine data, full OCR, notification infrastructure and family access. No new medical claims.

## Foundation QA
See QA_REVIEW.md. Local storage conflict handling is best effort, not a transactional database. Existing personal-data limits unchanged.

## Foundation optimization
See PERFORMANCE_REVIEW.md. Prioritize bounded DOM work, single-pass schedule calculations, cancellation of obsolete requests, and mobile-friendly rendering. No changes to medical recommendations or data format.

## CareVault milestone 1
See CAREVAULT.md. Local experimental encryption; no clinical approval or cloud expansion claimed.

## Ascension integrated release
Five-phase local-first implementation; see ASCENSION.md for exact scope and gates.
