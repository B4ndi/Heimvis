# heimvis.no

Static website in `site/` (no build step, no JavaScript) served by **Cloudflare Pages**. This file lives outside `site/` so Pages does not publish it.

Pages: home, `/personvern/` (privacy), `/vilkar/` (terms), `/support/`, `/.well-known/security.txt`.

Universal links: `/.well-known/apple-app-site-association` (served as `application/json` by `_headers`) lets the iOS app open `https://heimvis.no/bli-med/CODE`. Without the app, `_redirects` rewrites those URLs to the fallback page `/bli-med/` (noindex, not cached). The AASA must be served from the apex without redirects.
Security headers are in `_headers` (strict CSP, HSTS, no framing). The CSP allows only same-origin styles, images and fonts, and no inline `style=""` attributes, so every style lives in `style.css`.

## Design

"Huset om natta": night blue `#141C2B`/`#1E2A3F`, lamp gold `#F2B33D`, paper `#F7F1E6`, ink `#1A2233`, and the app's feature colours as lit windows. Headings use Bricolage Grotesque (OFL, self-hosted in `fonts/`, latin subset incl. æøå); body text uses the system font. Shared with the app (`src/constants/theme.ts`). App screenshots in `img/` are 600 px wide WebP made from the App Store screenshots in the owl-house look (PR #24); replace them when the app changes. `og.jpg` is rendered from HTML (night background, owl house, skyline).

## At launch

Swap the two `<span class="store">` elements on the home page (and the one on `/bli-med/`) for `<a class="store" href="https://apps.apple.com/no/app/heimvis/id6840007298">`, and change "Kommer i januar til" to "Last ned i". Update the FAQ answer "Når kan jeg laste ned appen?".

Cloudflare rewrites HTML on the way out unless told not to. The CSP blocks the scripts it injects, so:
- Every e-mail address (link or plain text) is wrapped in `<!--email_off-->…<!--/email_off-->`. Without it, Email Address Obfuscation replaces the address with "[email protected]" and the decoder script is blocked. Keep the wrapper on new addresses, or turn the feature off (Security → Settings → Email Address Obfuscation).
- Turn off automatic Web Analytics for the zone (Analytics & Logs → Web Analytics); the site promises no tracking and the beacon is blocked anyway.

Link previews use `og.jpg` (1200×630); iOS home-screen icon is `apple-touch-icon.png`.

## Setup (once)

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → `B4ndi/heimvis`.
2. Production branch `main`, framework preset *None*, build command empty, **build output directory `site`**.
3. The domain is registered at **Domeneshop**. Cloudflare Pages can only serve the apex (`heimvis.no`) when the zone's DNS is on Cloudflare, so:
   - Cloudflare → Add a domain → `heimvis.no` (Free plan). Cloudflare imports the existing records; check them.
   - Domeneshop → Mine domener → heimvis.no → Navnetjenere: replace with the two Cloudflare nameservers. The registration stays at Domeneshop.
   - Email: if Domeneshop forwarded mail, recreate it with Cloudflare Email Routing (free) for `support@` and `security@`. Keep the SPF/DKIM/DMARC records for Resend (`docs/production.md`).
4. Pages project → Custom domains → add `heimvis.no` and `www.heimvis.no`.
5. Every push to `main` deploys; PRs get preview URLs.

## Before App Store submission

- Keep the privacy text in sync with `src/app/personvern.tsx`, and add Resend to the processor list when it is set up.
- Renew `Expires` in `security.txt` before it lapses.
- Android App Links: add `.well-known/assetlinks.json` (needs the Play signing certificate fingerprint).
