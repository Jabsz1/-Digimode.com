V7 LAUNCH NOTES
Set TRUST_HTTPS_PROXY=true only behind a trusted proxy that overwrites X-Forwarded-Proto. Verify HTTPS and www redirects on staging before launch. Keep one Node process. Back up media/ as well as images/ and SQLite. Set scheduled dates in Appearance to end the Christmas theme. Review the privacy notice and product claims with the owner. Test on a real phone.

DIGI MODE STUDIO V7.0 — VERPEX / CPANEL EDITION
================================================
This edition is separate from V4.1 Vercel + Supabase. The storefront, seven
catalogue departments (including refrigerators/freezers), original 23 products,
Instagram-inspired product studio, professional insights, CRM, and updates &
promotions are preserved. Production uses a private SQLite database and local
WebP photo files, not Supabase. No external database account or GitHub needed.

1. TRY THE DEMO ON WINDOWS FIRST
--------------------------------
Install Node.js 22.13+ (prefer a currently supported patched Node.js 22 or 24).
Extract this ZIP, open Digimode in VS Code, open Terminal, run:
  npm run demo
Open http://localhost:3000 or http://localhost:3000/admin
Demo email: demo@digimode.test
Demo password: DigimodeDemo123!
Demo is loopback-only; its records and images go into .demo-data/.
Stop with Ctrl+C. To clear demo records and restore 23 products, run:
  npm run demo:reset
  npm run demo
This does NOT reset production records, nor source-code edits. Production does
not accept demo credentials. Do not upload .demo-data or .env to hosting.
If port 3000 is occupied, in PowerShell use $env:DEMO_PORT='3001' then npm run demo.
The Christmas theme, two responsive backdrops, and animated SVG Santa are bundled
locally; the animations need no external CDN. npm test runs the automated tests.

2. CONFIRM VERPEX HOSTING COMPATIBILITY BEFORE BUYING
---------------------------------------------------
Ask Verpex support to confirm your selected plan offers Setup Node.js App,
Node.js 22.13+ or 24, built-in node:sqlite (DatabaseSync), writable persistent
local disk supporting SQLite WAL locks, cPanel environment variables, HTTPS,
private application/data directories outside public_html, and request bodies
at least 12 MB for image uploads. Ask about backup coverage of private folders.
This code was tested with Node.js 22.16.0; hosting account has not been tested.
Official guide: https://kb.verpex.com/docs/how-to-setup-nodejs-app-in-cpanel

3. UPLOAD TO CPANEL
------------------
- Open cPanel > File Manager. Upload ZIP into your HOME directory (not public_html).
- Extract it. Rename the extracted Digimode folder to digimode if desired.
- Keep application source, database, environment secrets, backups and uploads
  OUTSIDE the web document root (public_html). Do not copy source into public_html.
- cPanel > Software > Setup Node.js App > Create Application.
  Node.js version: 22.13 or newer 22.x, or 24.x.
  Application mode: Production.
  Application root: digimode (relative to home, match actual directory case).
  Application URL: your domain, root path / (not a subdirectory).
  Application startup file: app.js.
- Add environment variables in the application settings (values are examples):
  ADMIN_EMAIL = your actual private email address
  ADMIN_PASSWORD = your unique strong password (12–256 characters; use 20+)
  SITE_URL = https://your-actual-domain.com
  DATA_DIR = /home/YOUR_CPANEL_USERNAME/digimode-data
  NODE_ENV = production
  Replace the account name in DATA_DIR with the actual cPanel username and
  ensure the directory is writable by your application, not web-accessible.
  Do not use the demo login or example password. Do not put credentials in JS.
  No PORT variable is normally needed: Passenger controls the listening port.
- Save/create and start or restart the app. If cPanel requires Run NPM Install,
  use it; there are no external dependencies. Use one application worker for pending uploads. No build step is required in production.
- Enable SSL (AutoSSL or the provider's SSL tool), and enforce HTTPS using cPanel.
  Configure the domain DNS according to Verpex instructions. Ensure the app URL
  is assigned to the domain root; no other site should intercept those routes.
- Visit https://your-actual-domain.com and /admin. Sign in with ADMIN_EMAIL and
  ADMIN_PASSWORD. First launch seeds 23 products only if the database is empty.
  There is no public registration. A new admin password requires a cPanel app restart.
  If login loops, check HTTPS (production cookies are Secure), credentials and logs.
  If SQLite fails, check Node version/module availability and disk permissions.
  Do not run npm run demo on the hosting account.

4. WORKFLOW AND DATA
--------------------
Products: upload/camera -> name, brand, price, department -> publish; edit/delete.
Professional dashboard: page-view counts, catalogue metrics, leads and posts.
CRM: add leads, track stages, deal values, follow-up dates and private notes.
Updates & Promotions: compose text, optional image, publish or save draft.
Published posts show on homepage. Unpublished post images are only served to admins
in production (previously published images may have been saved by visitors).
Product and published promotion changes need no source upload or redeployment.
Production DATA_DIR contains digimode.sqlite (plus possible WAL/SHM files) and images/.
The database stores catalogue, CRM, promotions, counters and hashed session tokens.
Do not delete DATA_DIR during upgrades. To upgrade code, back up, stop app, replace
source outside the data directory, then restart. Demo records never migrate automatically.

5. BACKUPS AND SECURITY
-----------------------
Arrange provider backups covering DATA_DIR, plus independent periodic backups.
For a consistent manual backup, stop ALL app processes first; copy the complete
DATA_DIR (including SQLite sidecar files if present) into a private backup archive.
Restart the application. Test restoring the archive on a separate private instance.
Store credentials separately and keep backups off the public web root. Do not send
customer CRM data or passwords in screenshots. Use a unique admin password and HTTPS.
The admin password comes from a private cPanel env variable; it is verified via scrypt
and not written into the app database. Session tokens are random, hashed in SQLite,
expire after one hour, and are invalidated on logout or changed credentials. Login
attempt limiting is global to this single-admin app; repeated failures may temporarily
block the legitimate admin too. No MFA or public registration. Use host account MFA.
The demo has simpler security and is for local testing only, never real customer data.

6. PRE-LAUNCH CHECKLIST
-----------------------
Run npm test locally. Test actual Verpex deployment: SSL, login, logout, wrong password,
unauthenticated CRM/mutation denial, products and photo uploads, published/unpublished
promotions, CRM record edits, mobile camera, layout and analytics. Restart from cPanel
and verify records persist. Test backups. Replace the duplicate National 45L/60L oven
photo with verified product photography. Add real social URLs if needed.
The analytics are page requests (including reloads/bots), not unique people or audited
revenue. CRM records are manual and WhatsApp conversations are not imported. No actual
refrigerator products were supplied; the department is intentionally empty at first.
This is a small-catalogue, single-host SQLite implementation; not designed for
multi-server replication or heavy concurrent traffic. No live Verpex account access,
physical camera testing or independent security audit was performed.
