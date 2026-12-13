# Nainom
Web-first sample-data rebuild, separate from Android. Visible product name is Nainom only.
## Run
Run `node web/build.mjs` from the repository root, then `python -m http.server 8080 --directory web-dist`. Open http://localhost:8080. For Cloudflare Pages Git integration, choose main, framework None, root default, build command `node web/build.mjs`, output directory `web-dist`, NODE_VERSION=22. Netlify is not needed. HTTPS is required outside localhost. Do not replace the Android build.
Read [MASTER_PLAN.md](MASTER_PLAN.md) for the web project standard and release gates.
## Delivered
Responsive CSS grid, original SVG mark and instrument, layered gradient surfaces, motion preferences, hash navigation, daily and anchored 2/3/7-day sample recurrence, add/edit/end schedules, journal, undo, date selection, sample notes, appearance controls, offline shell and manifest, official reference links. No external rendering dependency or paid API.
## Safety and release
Experimental fictional data only. Browser storage is unencrypted; do not enter patient information. No reliable background alarms, medication recommendations, interaction clearance, clinical translation or medical validation. Official references are external links, not a built-in verified database. Browser support, installation, offline behavior, accessibility, physical-device performance, and all user flows require manual validation. SVG icon support varies by platform. CI checks engine and syntax, not full browser UX.
## Next gates
Add cross-device browser tests, durable IndexedDB schema and privacy design, isolated family profiles, more recurrence shapes, inventory, sourced reference reader with clear identity and jurisdiction, reminders feasibility, validated safety information and clinical/security review. Integrate more MotionCore effects with real workflows, reduced-motion alternatives and measured performance rather than effect-count claims.

## UpdateCore
Every production build hashes the exact shipped shell files and embeds the fingerprint in the service worker, so a changed asset produces a new worker automatically. It precaches the entire release before becoming ready. The page checks on startup, foreground/focus (throttled), reconnect, manually from Space, and every five minutes while visible. A waiting worker prompts Update now or Later; no forced reload of a tab with an open editor or failed local save. Other tabs receive a refresh prompt if a new worker takes control. When all tabs close, normal service worker activation can apply the next release automatically. Saved fictional data stays in the same origin's local storage. No closed-app push notifications, no guarantee of timely browser checks, no cross-origin data migration. Do not deploy the raw web folder for production: use the build output. Keep future release assets in the build and worker lists. Update behavior requires real browser validation.

## Supabase preview
Apply `supabase/migrations/202612130001_preview_foundation.sql` using the project SQL editor. Space → Cloud connection checks a constant RPC response only; it never sends local records. The theme/motion table is restricted to authenticated owners. Verify actual authenticated cross-user isolation before implementing accounts or sync. No real health data. The SQL has not been applied by the GitHub connector.

## Install-first public landing
Browser visits show the interactive landing and installation guide. Standalone display opens app.html; normal browser visits to app.html return to installation. This is a UX gate, not authentication or a way to prove installation. The demo never stores or transmits health data. Native install prompts are browser-dependent; use the manual guide when absent. Real-device testing remains necessary.

## Cloudflare navigation compatibility
Precache normalizes redirected same-origin HTML responses to fresh Response objects, avoiding Chromium navigation failures. CI simulates Cloudflare extensionless redirects and exercises offline reloads. If an older cache blocks launch, close installed app windows and visit /recover in Chrome, press Repair app files, close that tab, and relaunch. This preserves localStorage.

## Online preview setup
Apply `supabase/migrations/202612130002_online_preview.sql` in Supabase SQL Editor. Expected RLS true, anonymous privileges false, four policies. Create two dedicated test users in Authentication > Users (email/password, confirmed); do not enable public registration for this preview. Sign in within Settings, load the demo, select sample doses and save. Sign in on a second device with the same test user and load; verify a different user cannot see the first user's demo. Sign out and repeat. Sessions are memory-only and expire. Local schedules and notes never sync. Explore searches openFDA public labels; direct service can be unavailable or quota-limited. No health data should be used.

## Guide and login
Use the top-right account icon or Settings > Sign in. Create confirmed test users in Supabase Authentication > Users. Explore > Medicine guide supports local name filtering and online product search, exact-label details, source links and sample-only add flow. No user records are sent to medicine search; search terms themselves are sent to openFDA. No new migration required beyond online preview.
