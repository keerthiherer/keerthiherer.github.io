# Keerthibalan G — Engineering Portfolio V2

Premium static portfolio for <https://keerthiherer.github.io/>. It preserves the existing engineering content while adding a component-based data layer, visual gallery, verified competition records, social-feed adapters, interactive timeline, project modals and a refreshed visual system.

## Structure

- `index.html` — semantic page content, metadata, section roots and native dialogs
- `assets/style.css` — responsive ECE design system, gallery, event, feed, modal and footer styles
- `assets/script.js` — ES module entrypoint that loads data and initialises components
- `assets/js/` — reusable modules for interactions, gallery, event detail, social feed and modals
- `assets/data/gallery.json` — gallery content, categories, image paths and illustration flags
- `assets/data/events.json` — verified Singapore–India Hackathon event record
- `assets/data/social-feed.json` — feed endpoint configuration and profile URLs
- `assets/data/social-fallback.json` — optional verified manual posts; empty by default
- `assets/gallery/` — genuine repository screenshots and labelled concept illustrations
- `serverless/social-feed.worker.js` — Cloudflare Worker adapter for official APIs
- `scripts/verify.mjs`, `scripts/build.mjs` — dependency-free verification and static build
- `profile.jpeg` — portrait used in the page and social metadata
- `og-image.png` — generated social preview card
- `EVIDENCE_TODO.md` — internal checklist for resume, certificates, photographs and API credentials
- `robots.txt`, `sitemap.xml` — crawler metadata

## Local preview

The site uses ES modules and `fetch()` for JSON, so serve the folder rather than opening the file directly:

```powershell
python -m http.server 8000
```

Then visit <http://localhost:8000>.

## Build and verification

```powershell
npm run verify
npm run build
npm run check
```

`npm run verify` checks internal anchors, duplicate ids, JSON validity, gallery paths, event gallery categories, required assets, forbidden debug copy and JavaScript syntax. `npm run build` writes a deployable `dist/` copy while preserving root-relative paths for GitHub Pages.

## Gallery workflow

1. Add verified photographs or screenshots to `assets/gallery/`.
2. Edit `assets/data/gallery.json` with the real `src`, `alt`, `category`, `description` and `aspect`.
3. Set `placeholder` to `false` for verified images.
4. Re-run `npm run verify`.

Genuine GitHub README screenshots are used for `jarvisai`, the Scouts app and the Scouts SQL tool. Other non-portrait items are concept illustrations, not event photography.

## Verified records

### Smart India Hackathon 2025

`SIH25266`, Hardware, MoA&FW / DoA&FW (Crops). Official result: team Mindsmiths, Rajalakshmi Engineering College, Winner, ₹1,50,000, with IIT Roorkee as nodal centre.

- <https://www.sih.gov.in/sih2025/sih2025-grand-finale-result>

### Singapore–India Hackathon 2026

Fourth edition, 15–17 November 2026 at Singapore Management University. Team Meraki, including Keerthibalan, was International Runner-Up in the Sustainability and Climate Action track.

- <https://news.smu.edu.sg/news/2026/11/18/singapore-india-hackathon-2026-names-four-winning-ideas-better-future>

### Publication

`Real-Time College Bus Tracking and Student  Attendance Management Using (LoRa) and IoT  Technologies`, 14 March 2025, DOI `10.5281/zenodo.20783889`. IEEE indexing is not asserted.

- <https://doi.org/10.5281/zenodo.20783889>

## Social feed integration

The browser never holds tokens and never scrapes profile pages. Set `endpoint` in `assets/data/social-feed.json` to the deployed Worker path, for example `/social-feed` when the Worker is routed on the same custom domain. The browser refreshes the feed on load, on the manual button and every `refreshIntervalMs` while the tab is visible; the default is `900000` ms.

Deploy `serverless/social-feed.worker.js` as a Cloudflare Worker with these bindings:

- `SOCIAL_FEED_ALLOWED_ORIGIN` — exact site origin, or `*`
- `SOCIAL_FEED_ORIGIN` — origin used by scheduled refreshes when building image-proxy URLs
- `INSTAGRAM_USER_ID`, `INSTAGRAM_ACCESS_TOKEN` — Instagram Graph API media access
- `SOCIAL_TOKENS` optional KV namespace storing `instagram_access_token`
- `INSTAGRAM_GRAPH_BASE` optional API version override
- `INSTAGRAM_LIMIT` optional media limit; defaults to `4`
- `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_PERSON_URN` optional approved personal-post access
- `LINKEDIN_FEED_URL` optional approved HTTPS provider endpoint returning `{ posts: [...] }`
- `LINKEDIN_FEED_HOSTS` optional comma-separated HTTPS host allowlist for `LINKEDIN_FEED_URL`
- `LINKEDIN_PROFILE_URL` optional fallback profile link
- `LINKEDIN_MEDIA_HOSTS` optional comma-separated image host allowlist; defaults to `media.licdn.com`
- `LINKEDIN_LIMIT` optional post limit; defaults to `4`
- `SOCIAL_CACHE` optional KV namespace; `SOCIAL_CACHE_TTL` defaults to `900` seconds
- `LINKEDIN_API_VERSION` defaults to `202611`

The Worker calls official endpoints only:

- Instagram Graph API: <https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started>
- LinkedIn Posts API: <https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api?view=li-lms-2026-11>

Instagram long-lived tokens should be refreshed server-side and stored in `SOCIAL_TOKENS`; never put an access token in `assets/data/social-feed.json` or any client file. LinkedIn personal feed retrieval requires an approved app with `r_member_social`; LinkedIn's built-in single-post embed does not auto-update and is not used as a feed. LinkedIn REST post images are served through the Worker's `/social-feed-image` proxy so short-lived `downloadUrl` values and bearer tokens never reach the browser. If an API is unavailable, the site shows verified profile links or only manually verified posts from `social-fallback.json`.

A Cloudflare cron trigger can call the Worker's `scheduled` handler to refresh the KV cache before visitors arrive. The Worker serves cached JSON until `SOCIAL_CACHE_TTL` expires and falls back to stale cached posts if both live providers fail.

## Deployment

GitHub Pages serves the repository root directly. Keep generated `dist/` out of commits. If deploying `dist/` separately, copy its contents to the site root so all paths remain unchanged. No server-side code is executed by GitHub Pages; the Worker is deployed separately.

## Content notes

No resume PDF, patent number, granted-patent claim, iTNT certificate, hackathon photographs or official IEEE indexing record are present in this repository. The Resume CTA requests the file by email. See `EVIDENCE_TODO.md` for the exact items needed before adding stronger claims.
