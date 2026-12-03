# SwiftWorks

The SwiftWorks studio website, with a solid Maple and Plum palette,
Renaissance-inspired artwork, responsive typography, and a Canvas2D ASCII
background. Motion uses GSAP, ScrollTrigger, and one Lenis controller.

**Live site:** [swiftworks.pages.dev](https://swiftworks.pages.dev/)

## Run locally

Requires Node.js 22 or later.

```sh
npm ci
npm run build
node preview.mjs 4178
```

Open [localhost:4178](http://localhost:4178/). Optimized artwork, fonts, and
pinned animation libraries are included, so the site does not rely on a CDN.

Open [Strokes C](http://localhost:4178/strokes-c/) to preview the interactive
brushstrokes, the painted ship transition, and translucent text cards.

## Verify

```sh
node package-pages.mjs
npm run verify
```

Checks cover the generated files, links, response behavior, theme bootstrap,
ASCII sampling, and text contrast. The local `/qa-ascii/` route exercises the
Canvas renderer. `/qa-full/` provides a local full-motion preview. Neither route
is included in the public deployment.

## Project structure

- `src/`: styles, scripts, optimized artwork, fonts, and vendor licenses.
- `build.mjs`: generates the static pages and assets in `dist/`.
- `package-pages.mjs`: packages the allowlisted site as `build/_worker.js` for
  Cloudflare Pages Advanced Mode.
- `verify.mjs`: checks the local build.
- `verify-production.mjs`: compares the live site against the local build.

Generated output, deployment records, local screenshots, original artwork
masters, and environment files are excluded from Git.

## Enquiries

The form validates the project details and opens a draft in the visitor's email
app. The visitor reviews and sends it there. No email-delivery endpoint is
connected, and the website does not claim that a message has been delivered.

## Deployment

Use the Cloudflare `cf` CLI with the existing `swiftworks` Pages project.
After building and verifying, upload the generated Worker:

```sh
cf pages deployments create swiftworks --branch main --manifest '{}' --worker-js '@build/_worker.js'
```

Cloudflare credentials are supplied by the CLI login and are never stored in
this repository. This repository does not automatically deploy on push.

## Assets and dependencies

The artwork was generated for SwiftWorks and is included as optimized WebP/JPEG
assets. Font licenses and the GSAP and Lenis license notices are included beside
their files in `src/fonts/` and `src/vendor/`.
