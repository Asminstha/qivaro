# QA report, 31 December 2026
| Check | Result |
|---|---|
| Unit tests | 10/10 pass |
| Independent decode (OpenCV): versions 1-40 at L/M/Q/H, patterns and eyes, templates, logos, content types | 207/207 |
| Browser downloads decoded: PNG, SVG, JPEG, WebP, PDF, plus styled PNG, SVG, PDF | 8/8 |
| Browser flows in Chrome (preloader, carousel, validation, export, save, import/export, template, resize, 404) | 20/20 |
| Layout audit: 19 pages at 18 sizes (280-1536 px wide, portrait and landscape) | no problems found |
| Console errors, with CSP applied | none |
| Type check | passes, but with a stand-in for React's types |

Not tested: real phone cameras, printed codes, Firefox, Safari, iOS, Android, screen readers,
automated accessibility audit, Lighthouse, dependency audit, a clean `npm install`, a Wrangler or Cloudflare deployment, live hosting.
This release should not be called production-ready until those are done.
