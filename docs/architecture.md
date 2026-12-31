# Architecture
Content fields -> payload (`core/payloads.ts`) -> QR matrix (`core/qr.ts`) -> vector scene
(`core/render.ts`) -> SVG preview / PNG, JPEG, WebP via canvas / PDF via pdf-lib.
One scene drives preview and every export. PDF code is loaded only when first used.
Image tools run in a Web Worker where OffscreenCanvas exists. Projects live in IndexedDB and are
validated with Zod on read and import. All public routes are prerendered, then hydrated.

## Differences from the specification
The build environment could not install packages, so these substitutes are used:

| Specified | Used |
|---|---|
| Vite | esbuild and a prerender script |
| React Router | small history router (`app/router.tsx`) |
| Zustand | small store on `useSyncExternalStore` |
| Radix UI | native `dialog`, `details`, radio and range inputs |
| Tailwind | hand-written CSS with design tokens |
| Motion, Lucide | CSS transitions, text labels |
| Space Grotesk | Inter Display for headings |
| qrcode / qr-code-styling | own encoder based on Project Nayuki's algorithm, decode-tested |
| Vitest, RTL, axe, ESLint, Prettier | `node:test` and a Playwright script; lint and axe not run |

The store holds content and design together rather than in seven stores.
