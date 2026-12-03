# Security

Report a security problem privately to **goodworksbyswiftworks@gmail.com**.
You can also use the repository's **Security → Report a vulnerability** form.
Include the affected URL or file, impact, and the smallest safe reproduction.
Do not put credentials or personal data in a public issue. Do not perform
disruptive tests, access another person's data, or test third-party services.
This policy does not authorize access to systems or promise a bounty.

The deployed site serves an explicit allowlist of static files. It has no
account system, database, payment API, uploads, or server-side enquiry endpoint.
The enquiry helper opens a draft in the visitor's email application.

Run the security regression checks after changing response headers, deployment
files, form handling, browser storage, or dependencies:

```sh
npm ci --ignore-scripts
npm run build
node package-pages.mjs
npm run verify
npm run verify:security
npm audit --omit=dev
```

Never commit credentials. Generated output, environment files, local evidence,
and original artwork masters are excluded from the repository and deployment.
Changes to the source asset list require a matching review of
`site-manifest.mjs`. Refresh `.well-known/security.txt` before its expiry.

When updating GSAP or Lenis, synchronize the matching distribution files in
`src/vendor/` as well as the lockfile. Security checks compare all four bundled
library files against the installed packages so an outdated bundle cannot pass.
