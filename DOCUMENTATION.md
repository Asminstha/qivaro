# Qivaro documentation

Make Everything Scannable. A static QR code generator and image toolkit that runs in the browser.

Contents: 1. Setup · 2. Commands · 3. Settings · 4. Customizing · 5. Deploy to Cloudflare ·
6. How it works · 7. Using the app · 8. Security · 9. SEO · 10. Troubleshooting · 11. Before launch

## 1. Setup

You need [Node.js](https://nodejs.org) 22 or newer. Unzip, open a terminal in the `qivaro` folder:

    npm install
    npm run build
    npm run preview

Then open http://localhost:4173. While editing, use `npm run dev` instead: it rebuilds when a file
in `src` or `public` changes, then you refresh the browser. The included `dist/` folder is already built for a domain root.

`npm install` creates `package-lock.json`. Commit it so later installs use the same versions.

## 2. Commands

| Command | What it does | Extra needs |
|---|---|---|
| `npm run dev` | Builds, serves at port 4173 and rebuilds on change (no auto-refresh) | `npm install` |
| `npm run build` | Builds the site into `dist/` | |
| `npm run deploy` | Builds and publishes to Cloudflare Workers | Cloudflare account |
| `npm run preview` | Serves `dist/` locally with the security headers | build first |
| `npm test` | Unit tests | |
| `npm run test:layout` | Checks every page at 18 screen sizes | Playwright, preview running |
| `npm run typecheck` | TypeScript check | |
| `npm run test:decode` | Generates codes and reads them back with OpenCV | `pip install opencv-contrib-python`; the script calls `python3`, so on Windows run `npx tsx scripts/matrix.ts .qr-matrix` then `python scripts/decode.py .qr-matrix` |

Optional browser test: install `playwright` (`npm i -D playwright && npx playwright install chromium`),
have `pdftoppm` (Poppler) available, start the preview, then run `node scripts/e2e.mjs e2e-results`.
`URL` sets the address to test and `CHROME` a specific browser program.

## 3. Settings

### site.config.json
The one file to edit before going live:

    {
      "siteUrl": "https://your-address",
      "basePath": ""
    }

| Key | Meaning |
|---|---|
| `siteUrl` | Your live address, `https://` with no path or final slash. Adds canonical links, social image, structured-data addresses and `sitemap.xml`. |
| `basePath` | Only if the site lives in a sub-folder, such as `/qivaro`. Leave empty on Cloudflare. |

Environment variables `SITE_URL`, `BASE_PATH` and `PORT` (preview, default 4173) override it.
There are no API keys, passwords or `.env` files, and nothing secret belongs in this project.

### Other configuration files

| File | Controls |
|---|---|
| `wrangler.jsonc` | Cloudflare Workers: project `name`, output folder, 404 page |
| `.node-version` | Node version used by Cloudflare builds (22) |
| `package.json` | Commands and pinned package versions |
| `tsconfig.json` | Type checking |
| `netlify.toml`, `.github/workflows/pages.yml` | Other hosts; delete if unused |

## 4. Customizing

Rebuild after any change.

| To change | Edit |
|---|---|
| Colors (dark and light) | the two `:root` blocks at the top of `src/styles/app.css` |
| Fonts | files in `public/fonts`, `@font-face` rules in `app.css` |
| Logo | `Logo()` in `src/app/App.tsx`, `public/favicon.svg` |
| Social share image | `public/og.png` (1200×630) |
| Header links | `NAV` in `App.tsx` |
| Homepage sections, carousel cards, story steps | `src/pages/Home.tsx` (`CASES`, `STORY`, `QUICK`) |
| Preloader | markup in `scripts/build.mjs`, styles under "Preloader" in `app.css`, once-per-tab logic in `public/theme.js` |
| Moving gallery speed | `.track` animation time (50s) in `app.css` |
| "Fill an example" values | `EXAMPLES` in `src/app/content.ts` |
| FAQ, About, How to use, Privacy, Terms, type page titles | `src/app/content.ts` |
| Type page long text, tips and questions | `src/app/details.ts` |
| Page titles and descriptions | `src/app/routes.ts` |
| Default QR design | `DEFAULT_DESIGN` in `src/core/design.ts` |
| Templates | `TEMPLATES` in `design.ts` |
| Image limits (10 MB, 5 files, 24 MP) | `src/app/image.ts`; update the wording in `src/pages/ImageTools.tsx` |
| Logo upload limit (2 MB) | `src/app/files.ts` and its label in `src/pages/Generator.tsx` |
| Security headers and caching | end of `scripts/build.mjs` |

Check text contrast after changing colors, and run `npm run test:decode` after changing the
renderer or templates.

### Add a template
In `design.ts`, add to `TEMPLATES` (id, name, category, code color, background, extras):

    t("forest", "Forest", "Creative", "#14391f", "#ffffff", { pattern: "rounded", frame: "Scan me" }),

### Add a QR type
In `src/core/payloads.ts`, add to `QR_TYPES`:

    linkType("menu", "Menu", "Open a menu.", "Menu address", "https://…"),

For its own page at `/qr-code/menu`, add a `menu` entry to `LANDING` in `content.ts`
(title, lead, tip) and one to `DETAILS` in `details.ts` (use, tips, faq). For non-link types, copy an object such as `wifi` and write `fields`,
`check` and `build`.

### Add a text page
Add an entry to `ARTICLES` in `content.ts`, keyed by path such as `"/contact"`. The route,
prerendering and metadata follow. Link to it from the footer in `App.tsx`.

### Rename the product
Search `src`, `scripts` and `public` for "Qivaro". Changing the database name in
`src/app/db.ts` hides projects visitors already saved. The theme key appears in both
`public/theme.js` and `App.tsx`; change them together.

## 5. Deploy to Cloudflare

First time? Follow [DEPLOY-GUIDE.md](DEPLOY-GUIDE.md), which goes through GitHub, Cloudflare and
search engines step by step.

Set `siteUrl` in `site.config.json` first. If you do not know the address yet, deploy once,
copy it, set it and deploy again. Dashboard labels change from time to time.

### Option A: from your computer (Workers, recommended)

    npm install
    npx wrangler@4 login
    npm run deploy

`login` opens the browser to authorise your account. `deploy` builds and uploads `dist/`.
Your address looks like `https://qivaro.<your-subdomain>.workers.dev`. If the name is taken or
you want another, change `name` in `wrangler.jsonc`.

### Option B: automatic deploys from GitHub (Workers Builds)

1. Put the project in a GitHub repository (a private one is fine). Commit `package-lock.json`.
2. In the Cloudflare dashboard open **Workers & Pages**, create an application and import the repository.
3. Use the same project name as in `wrangler.jsonc`.
4. Build command `npm run build`, deploy command `npx wrangler deploy`.
5. Every push to the main branch now deploys.

### Option C: upload a folder (Cloudflare Pages, no command line for the upload)

1. Set `siteUrl`, then `npm run build`.
2. In **Workers & Pages**, create a **Pages** project with drag-and-drop upload.
3. Upload the `dist` folder. To update, build again and upload a new deployment.

Pages reads `_headers` and `404.html` from `dist/`; `wrangler.jsonc` is not used.

### Custom domain (optional)
Open the project's settings and add the domain under domains. For Workers, the domain's
nameservers must be on Cloudflare. Then update `siteUrl` and redeploy.

### Dashboard settings to keep off
On a custom domain, leave **Rocket Loader**, **Email Address Obfuscation** and automatic
**Web Analytics** injection off. They add or rewrite scripts, which the security policy blocks.
If you turn analytics on, update the Content-Security-Policy and the privacy policy.

### After deploying, check
- The home page, `/qr-code/wifi/` and a made-up address (should show "Page not found").
- `/sitemap.xml` lists your address.
- In the browser's developer tools, Network tab, the page response has `content-security-policy`
  and `strict-transport-security` headers, and the Console shows no errors.
- A downloaded code scans.

### Rollback
In the project's deployments list, roll back to an earlier deployment.

### Other hosts
Netlify: `netlify.toml` is included. GitHub Pages: use the included workflow; it cannot apply
the security headers.

## 6. How it works

Content fields → payload (`core/payloads.ts`) → QR matrix (`core/qr.ts`) → vector scene
(`core/render.ts`) → preview, SVG, PNG, JPEG, WebP, PDF.

| Folder | Holds |
|---|---|
| `src/core` | QR encoder, content encoders, design rules, renderer |
| `src/app` | routing, state, export, storage, image processing, page text |
| `src/pages` | generator, templates, saved projects, image tools |
| `scripts` | build, preview, checks |

Saved projects are stored in the browser (IndexedDB) and validated when read or imported. The
theme choice uses localStorage. Nothing is sent to a server by the app. Your host may log requests.

Uploaded logos are converted to PNG. Link types accept only http and https; "Raw data" encodes
whatever is typed. Saved Wi-Fi passwords are not encrypted.

## 7. Using the app

The homepage has a live demo, a moving style gallery (with a pause button), a step-by-step guide
and a use-case carousel. "Use this style" opens the generator with that design applied.
The intro animation lasts under two seconds, plays once per tab and is skipped by a tap or key.
Devices set to reduce motion see no intro and no moving gallery.

1. Choose a type and fill in the fields.
2. Pick a template or adjust colors, pattern, corners, logo and frame.
3. Fix any warnings shown under the preview.
4. Download. Use SVG or PDF for print, PNG for screens.
5. Scan a printed proof before ordering a full run.

**Save locally** keeps a project in this browser. On Saved projects you can edit, duplicate,
delete, export and import them.

## 8. Security and privacy

**What protects visitors**
- No server code, database or accounts, so there is no application server or stored user data to breach.
- Codes, logos and images are processed on the device.
- Content-Security-Policy limits the page to its own files; framing is blocked.
- HSTS, `nosniff`, referrer, permissions and opener policies are set in `dist/_headers`
  (generated at the end of `scripts/build.mjs`).
- Link types accept only http and https. SVG logos are converted to PNG. Imports are validated.

**What it does not protect**
- Saved projects, including Wi-Fi passwords, are unencrypted in the visitor's browser.
- Destinations people encode are not checked for safety.
- HSTS applies to your host name; browsers remember it for a year, so serve HTTPS only.

**What you should do**
- Turn on two-factor authentication for Cloudflare and GitHub.
- Run `npm audit` after installing and every few months; update and retest.
- Commit `package-lock.json`.

No independent security audit or penetration test has been done.

## 9. SEO, AEO and GEO

Built in: prerendered pages, unique titles and descriptions, canonical links, sitemap, robots,
social tags, and structured data (WebApplication, WebSite, Article, FAQPage, BreadcrumbList).
Each type page has its own explanation, tips and questions.

After launch, add the site to Google Search Console and Bing Webmaster Tools and submit
`sitemap.xml`. To verify, copy the meta tag's `content` value into `googleSiteVerification` or
`bingSiteVerification` in `site.config.json` and redeploy (see DEPLOY-GUIDE.md, step 6).
Rankings and AI mentions cannot be guaranteed.

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| Unstyled page or broken links | `basePath` does not match where the site is served |
| No `sitemap.xml` | Set `siteUrl` in `site.config.json` and rebuild |
| Deploy fails on the project name | Make `name` in `wrangler.jsonc` match the Cloudflare project |
| Console shows a blocked script | Turn off the dashboard features listed in section 5 |
| Generator does nothing when opened as a file | Use `npm run preview` or a host; opening `index.html` from disk does not work |
| `typecheck` reports errors | It has not been run against React's real type definitions yet; the build does not depend on it |
| Code will not scan | Dark code on light background, 4-module margin, smaller logo, shorter content, larger print |

## 11. Before launch

- Test on iPhone and Android, with printed codes.
- Test in Firefox and Safari; run an accessibility audit and Lighthouse; run `npm audit`.
- Check the name for trademark and domain conflicts.
- Have the privacy policy and terms reviewed; both are drafts.
- Choose a license (none is granted yet).

See `docs/qa-report.md` for what has been tested and `docs/qr-limitations.md` for limits and
features not built. Third-party: React, pdf-lib and Zod (MIT); esbuild and tsx (MIT), TypeScript
and sharp (Apache-2.0); Inter and JetBrains Mono fonts (SIL OFL).
