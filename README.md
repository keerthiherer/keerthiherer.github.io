# Keerthibalan G — Engineering Portfolio

Static GitHub Pages portfolio for <https://keerthiherer.github.io/>.

## Structure

- `index.html` — semantic page content, metadata and Open Graph tags
- `assets/style.css` — ECE-themed responsive design system
- `assets/script.js` — navigation, theme, filters, tabs, scroll state and reveal behaviour
- `profile.jpeg` — portrait used in the page and social metadata
- `robots.txt`, `sitemap.xml` — crawler metadata

## Local preview

No framework or build step is required. Open `index.html` directly, or serve the folder:

```powershell
py -m http.server 8000
```

Then visit <http://localhost:8000>.

## Verification

- JavaScript syntax: `node --check assets/script.js`
- HTML validation: `npx --yes html-validate index.html`
- Internal links: every `href="#..."` target must exist as an element `id`
- External links: GitHub profile/repository, LinkedIn, Instagram, email and the Melouz OS demo were checked against existing public sources

## Content notes

Publication titles/dates, patent identifiers and award details are intentionally omitted until verified information is supplied. There is no resume file in this repository, so the hero intentionally has no download-resume link.
