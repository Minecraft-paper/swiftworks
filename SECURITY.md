# Security

Report a security problem privately to **goodworksbyswiftworks@gmail.com**.
You can also use the repository's **Security → Report a vulnerability** form.
Include the affected URL or file, impact, and the smallest safe reproduction.
Do not put credentials or personal data in a public issue. Do not perform
disruptive tests, access another person's data, or test third-party services.
This policy does not authorize access to systems or promise a bounty.

The site serves an explicit asset allowlist and a same-origin POST /api/enquiry
endpoint. The endpoint verifies Turnstile server-side, checks its hostname and
action, rejects token replay, bounds and validates input, and uses D1 counters
to limit abuse. Enquiries are stored privately before an HMAC-authenticated
Google Apps Script relay sends them to the studio's fixed Gmail address. The
relay checks timestamps, validates input, and cannot read the inbox. Its private
signing key is held only in Pages secrets and Script Properties. There is no public database-read route, account system, payment
API or upload endpoint.

Sender confirmations use a fixed HTML template and plain-text fallback with an enquiry reference, without
echoing visitor-supplied text or links. The validated email field is the only
confirmation recipient. A failed confirmation never resends the studio copy;
duplicate requests do not resend either email.

Run the security regression checks after changing response headers, deployment
files, form handling, browser storage, or dependencies:

```sh
npm ci --ignore-scripts
npm run build
node package-pages.mjs
npm run verify
npm run verify:security
npm run verify:enquiry
npm audit --omit=dev
```

Never commit credentials. Generated output, environment files, local evidence,
and original artwork masters are excluded from the repository and deployment.
Changes to the source asset list require a matching review of
`site-manifest.mjs`. Refresh `.well-known/security.txt` before its expiry.

When updating GSAP or Lenis, synchronize the matching distribution files in
`src/vendor/` as well as the lockfile. Security checks compare all four bundled
library files against the installed packages so an outdated bundle cannot pass.
