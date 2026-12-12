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
npm run verify:security
npm run verify:seo
npm run verify:enquiry
npm audit --omit=dev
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
- `site-manifest.mjs`: explicit public file allowlist used by the build and packager.
- `site-security.mjs`: CSP hashes and shared security headers.
- `seo.mjs`: page descriptions, social metadata and homepage structured data.
- `policies.mjs`: factual policy content and pending business-identity disclosures.

Generated output, deployment records, local screenshots, original artwork
masters, and environment files are excluded from Git.

## Enquiries

The form sends name, email and project brief to the same-origin Pages Worker.
The Worker verifies the Turnstile token, hostname and action, validates bounded
input, checks a honeypot and uses D1 to limit requests and reject token replay.
It stores enquiries privately before a Google Apps Script relay sends them to the
studio's fixed Gmail inbox. Requests to the relay carry an HMAC signature and a
short-lived timestamp. The browser shows success only after the delivery service confirms
acceptance. Errors preserve the visitor's text. There is no public database-read
route. Uncertain deliveries remain in D1 for manual review, so retries cannot
accidentally send the same enquiry twice.

After delivering the studio copy, the relay sends a Maple/Plum HTML receipt with
a plain-text fallback to
the validated sender email, with the enquiry reference and Reply-To set to the
studio. It does not echo the submitted name or brief into that email. Duplicate
requests do not resend either message. A confirmation failure does not reject or
resend an enquiry already delivered to the studio; its status is recorded in the
private delivery diagnostic. Both messages use the Google account's mail quota.

Pages secrets: TURNSTILE_SECRET, ENQUIRY_SALT, DELIVERY_SECRET and FORM_ENDPOINT. The ENQUIRIES
binding uses the private D1 database initialized with server/enquiries.sql.
Keep secrets and enquiries out of Git and public assets. Routine cleanup removes
database copies older than 90 days during subsequent submissions.

The relay source is `google-apps-script/enquiry-relay.gs`; it is excluded from
public website assets. Deploy it from the studio's Google account as a web app
executing as the owner, accessible to Anyone. Run `configureRelay` once and
authorize only email sending. It stores a private key in Script Properties and
sends the same key as a private JSON attachment to the studio. Configure that key
as the Pages `DELIVERY_SECRET` and the web app URL as `FORM_ENDPOINT`. Never commit
the attachment. The relay cannot read the Gmail inbox, sends the studio copy only
to the fixed studio address and the receipt only to the validated email field,
rejects unsigned/expired payloads and checks the remaining send quota.

## Security and policies

The site blocks arbitrary inline scripts, remote scripts other than the
Cloudflare Turnstile API, framing and native
form submissions. Its prepaint theme script is authorized by a content hash.
Inline style attributes remain permitted for GSAP animation; inline style
elements need a matching hash. HTTPS, resource isolation and other response
headers are set by the Pages Worker, including on errors.

Read the [policy index](https://swiftworks.pages.dev/policies.html) and
[security reporting policy](SECURITY.md). There are no optional tracking tags
or social embeds. Turnstile provides essential form protection. The cookie page lets visitors
clear the saved appearance preference. Country, legal operator, address,
registration and jurisdiction-specific terms still require owner confirmation.

`verify:security` needs `npm ci` first. It checks headers, CSP hashes, private
routes, enquiry validation, the deployment allowlist and credential patterns in
available Git history. It also compares bundled GSAP and Lenis distribution
files against installed dependencies; synchronize `src/vendor/` when updating
those packages. Pattern scans are not a guarantee that every secret is absent.

## Search visibility

`seo.mjs` defines unique descriptions, complete sharing metadata and the
homepage Organization, WebSite, WebPage and Service structured data. The
sitemap lists the 10 canonical pages; the error page is marked `noindex`.
Homepage links use `/`, and the Worker permanently redirects `/index.html`
to `/` while preserving query parameters. No analytics or tracking tags are
added. The homepage publishes Google's ownership-verification tag for the
SwiftWorks account; keep it in place after verification. Sitemap submission
and performance reports are managed in Google Search Console.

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
