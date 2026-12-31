# Qivaro

Make Everything Scannable. A static, browser-only QR code generator and image toolkit.
Start with DOCUMENTATION.md for setup, configuration and deployment.
No backend, database, accounts, paid services or tracking.

## Fastest way online
`dist/` is already built for a domain root. Upload that folder to Cloudflare Pages (direct upload) or
drag it onto Netlify. See `docs/deployment.md`.

## Develop
Requires Node 22+.

    npm install
    npm run build        # static site in dist/
    npm run preview      # http://localhost:4173
    npm test             # unit tests
    npm run typecheck
    npm run test:decode  # needs: pip install opencv-contrib-python

`npm run dev` rebuilds on every change; refresh the browser to see it.

## Layout
    src/core    QR encoder, content encoders, design rules, vector renderer (no DOM UI)
    src/app     routing, state, export, storage, image processing, page copy
    src/pages   generator, templates, saved projects, image tools
    scripts     build, preview server, decode and browser checks

## Before you publish
- Check the name "Qivaro" for trademark and domain conflicts.
- Have the privacy policy and terms reviewed; both are drafts.
- Choose a license (none is granted yet).
