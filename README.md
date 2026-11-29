# Keerthibalan G — Engineering Portfolio V2

Premium static portfolio for <https://keerthiherer.github.io/>. It preserves the existing engineering content while adding a component-based data layer, visual gallery, Singapore–India Hackathon milestone, social-feed adapters, interactive timeline, project modals and a refreshed visual system.

## Structure

- `index.html` — semantic page content, metadata, section roots and native dialogs
- `assets/style.css` — responsive ECE design system, gallery, event, feed, modal and footer styles
- `assets/script.js` — ES module entrypoint that loads data and initialises components
- `assets/js/` — reusable modules for interactions, gallery, event detail, social feed and modals
- `assets/data/gallery.json` — gallery content, categories, image paths and placeholder flags
- `assets/data/events.json` — editable Singapore–India Hackathon event record
- `assets/data/social-feed.json` — feed endpoint configuration and profile URLs
- `assets/data/social-fallback.json` — optional verified manual posts; empty by default
- `assets/gallery/` — clearly labelled SVG placeholders, not fake event photographs
- `serverless/social-feed.worker.js` — Cloudflare Worker adapter for official APIs
- `scripts/verify.mjs`, `scripts/build.mjs` — dependency-free verification and static build
- `profile.jpeg` — portrait used in the page and social metadata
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

`npm run verify` checks internal anchors, duplicate ids, JSON validity, gallery paths, event gallery categories and JavaScript syntax. `npm run build` writes a deployable `dist/` copy while preserving root-relative paths for GitHub Pages.

## Gallery workflow

1. Add real photographs to `assets/gallery/`.
2. Edit `assets/data/gallery.json` with the real `src`, `alt`, `category`, `description` and `aspect`.
3. Set `placeholder` to `false` for verified images.
4. Re-run `npm run verify`.

Only `profile.jpeg` is currently a real photograph. All other gallery artwork is explicitly labelled as an illustrative placeholder.

## Singapore–India Hackathon record

Edit `assets/data/events.json` when verified details are available. The current record states finalist-from-India status, Rajalakshmi Engineering College Chennai representation, 15–17 November 2026 at SMU Singapore, and the announced organisers and partner. Challenge title, problem statement, team name and outcome beyond finalist status are intentionally left unset.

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

Publication titles/dates, patent identifiers, award details, hackathon challenge details and social posts are intentionally omitted until verified. No resume file exists in this repository, so no download-resume link is shown.
