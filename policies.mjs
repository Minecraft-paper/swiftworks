const contact = '<a href="mailto:goodworksbyswiftworks@gmail.com">goodworksbyswiftworks@gmail.com</a>';
const identityNote = '<p class="policy-note">SwiftWorks’ legal operator, public business address and operating country are awaiting confirmation. These details must be confirmed before a project agreement. This notice does not claim compliance with a particular country’s laws.</p>';

export const policies = {
  'policies.html': {
    title: 'Policies & information',
    body: `<p>How this website works, how to contact the studio, and what to agree before a project.</p>
      <ul class="policy-index">
        <li><a href="privacy.html">Privacy notice</a> — enquiries, hosting, retention and data requests.</li>
        <li><a href="cookies.html">Cookies & preferences</a> — browser storage and your theme choice.</li>
        <li><a href="terms.html">Terms of use</a> — using this website and discussing a project.</li>
        <li><a href="project-policy.html">Project policy</a> — scope, fees, access and handover.</li>
        <li><a href="refunds.html">Cancellation & refunds</a> — how to raise a cancellation or payment issue.</li>
        <li><a href="accessibility.html">Accessibility</a> — features, limitations and feedback.</li>
        <li><a href="security.html">Security reporting</a> — reporting a problem privately.</li>
        <li><a href="credits.html">Artwork, font & library credits</a>.</li>
      </ul>
      <h2>Business details</h2><p>SwiftWorks is the studio name used on this website. Contact ${contact} for business, privacy, accessibility and project questions. No registration number, registered address or tax status is claimed on this site.</p>${identityNote}`,
  },
  'privacy.html': {
    title: 'Privacy notice',
    body: `${identityNote}<h2>Contact and scope</h2>
      <p>This notice covers swiftworks.pages.dev. For privacy questions or a request about information you have sent to the studio, contact ${contact}.</p>
      <h2>The enquiry form</h2>
      <p>The form asks for your name, email address and project brief. Typing does not send those fields or save them in the site’s browser storage. Selecting “Send enquiry” sends them to SwiftWorks’ server for validation, private storage and delivery to goodworksbyswiftworks@gmail.com. Your browser may independently autofill or restore fields.</p>
      <p>Cloudflare Turnstile processes browser and connection signals to check for bots. The server verifies its token, checks a hidden bot-trap field, limits repeated requests and records used verification tokens to prevent replay. Rate-limit records use keyed hashes of IP and email addresses. These checks are for security, not advertising.</p>
      <p>Keep your brief to what is needed to discuss the project. Do not include passwords, payment-card details, identity documents, health information or other sensitive personal information.</p>
      <h2>How we use your enquiry</h2>
      <p>The studio uses the message and contact details to send an automatic receipt confirmation, answer your enquiry, discuss or perform a project you request, keep necessary business records and handle complaints or legal obligations. The confirmation goes to the email address entered in the form and includes an enquiry reference; it does not repeat the project brief. Sending an enquiry does not subscribe you to marketing. There is no automated profiling or decision-making on this website.</p>
      <h2>Hosting, email and other providers</h2>
      <p>Cloudflare hosts the site, stores enquiries in a private D1 database and provides Turnstile spam protection. It may process IP addresses, request URLs, browser information and security events. See <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s privacy policy</a>. Google Apps Script and Gmail process your submitted name, email and project brief to deliver the enquiry to the studio’s inbox; see <a href="https://policies.google.com/privacy">Google’s privacy policy</a>. These providers may process data in countries other than your own. The site does not send your project brief to Turnstile.</p>
      <p>The application has no analytics, advertising tags, embedded social players, user accounts or payment collection. Fonts, illustrations and animation libraries are served from this site. See <a href="cookies.html">Cookies & preferences</a> for local theme storage.</p>
      <h2>How long information is kept</h2>
      <p>Private database copies enter routine deletion after 90 days; cleanup runs when the form processes submissions. Security counters expire after 10 minutes, one hour or one day, depending on the limit; used-token records expire after 10 minutes and are removed during cleanup. Email correspondence is retained only as needed to respond, manage an agreed project, meet applicable record-keeping duties or resolve a dispute. The website does not automatically delete messages from email accounts or control a provider’s security-log or backup retention. You can request earlier deletion through the contact address below.</p>
      <h2>Your choices and requests</h2>
      <p>You can ask what personal information the studio holds, request correction or deletion, and raise an objection or restriction request where applicable. Email ${contact} with enough context to locate your correspondence. Do not send an identity document with your initial request. Any identity check should be proportionate; legal record-keeping may limit deletion, in which case the reason should be explained.</p>
      <p>The rights, lawful bases, transfer requirements and complaint authority that apply depend on the relevant jurisdiction. These details remain subject to confirmation of the studio’s operator and country. No statutory right is excluded by this notice.</p>`,
  },
  'cookies.html': {
    title: 'Cookies & preferences',
    body: `<h2>What the application uses</h2>
      <p>The application does not set cookies or load analytics, advertising pixels or third-party embedded players. It stores one appearance preference only after you choose Day or Night in the header.</p>
      <dl class="storage-details"><dt>Storage key</dt><dd><code>swiftworks-scheme</code></dd><dt>Location and value</dt><dd>Local storage in your browser, containing “day” or “night”. It is not sent as an enquiry or used as a visitor identifier.</dd><dt>Purpose</dt><dd>Apply your requested palette before the page paints.</dd><dt>Duration</dt><dd>Until you replace it, clear it below, or remove this site’s browser data. There is no automatic expiry.</dd></dl>
      <h2>Use your system preference</h2>
      <p>Clear the saved choice to follow your device’s light/dark setting. Selecting Day or Night again saves a new choice. If browser storage is unavailable, the site still works.</p>
      <button class="policy-action" type="button" data-clear-preference disabled>Clear saved theme</button>
      <p role="status" aria-live="polite" data-preference-status></p>
      <noscript><p>Use your browser’s site-data settings to remove the saved theme.</p></noscript>
      <h2>Hosting protection</h2><p>The enquiry form loads Cloudflare Turnstile when it approaches the screen. Turnstile checks browser signals to prevent automated abuse. No advertising or analytics tags are loaded as part of this check.</p>
      <p>Cloudflare may set essential security cookies when its protection features apply. Their use and duration depend on the feature, rather than the theme setting above. See <a href="https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/">Cloudflare’s cookie information</a> for details. Browser settings can block or remove cookies, although a security challenge may then be unable to complete.</p>
      <h2>Optional tracking</h2>
      <p>There are currently no optional tracking categories to accept or reject, so no tracking-consent banner is displayed. Adding analytics, advertising or embeds requires a new privacy and consent review before they load.</p>`,
  },
  'terms.html': {
    title: 'Terms of use',
    body: `${identityNote}<h2>Using the website</h2>
      <p>This site introduces SwiftWorks’ website design and development services. Browsing it or sending an enquiry does not place an order, take payment, or create a project contract. A written proposal must identify the contracting party before work or payment begins.</p>
      <h2>Agreeing a project</h2>
      <p>The proposal must set out the scope, deliverables, responsibilities, price and currency, applicable taxes, payment milestones, schedule, review points and cancellation arrangements. Any third-party costs must be identified before you approve them. No price, tax-registration status, fixed delivery date or performance guarantee is advertised by this website.</p>
      <h2>Content and intellectual property</h2>
      <p>The illustrated scenes are AI-generated fictional artwork, not staff photographs, client commissions or proof of business results. Do not treat this website as a testimonial or an endorsement by a real client. Library and font licenses are listed in the <a href="credits.html">credits</a>. Rights to client content and project deliverables must be agreed in the proposal; these website terms do not transfer them.</p>
      <h2>Responsible use and external links</h2>
      <p>Do not use the site to distribute malicious content, attempt unauthorized access or interfere with other visitors. External sites and email applications are operated by their respective providers. Links are provided for information; there are no affiliate promotions on this site.</p>
      <h2>Your rights</h2>
      <p>Read the <a href="project-policy.html">project policy</a> and <a href="refunds.html">cancellation & refund information</a> before commissioning work. Nothing here excludes rights or liabilities that applicable law does not allow to be excluded. No exclusive court or governing-law clause is set until the relevant business and jurisdiction details are confirmed.</p>`,
  },
  'project-policy.html': {
    title: 'Project policy',
    body: `<p class="policy-note">Your written proposal must define the project terms before work begins. This page describes what needs to be agreed.</p>
      <h2>Scope, price and changes</h2><p>Agree the pages, features, content, integrations, deliverables and acceptance criteria. The proposal should state fees, currency, applicable taxes, payment milestones and any recurring or third-party charges. Additional work or costs require written agreement before they are incurred.</p>
      <h2>Content, ownership and access</h2><p>You should provide or approve material you have permission to use. Agree who owns each deliverable and when any transfer occurs, including third-party license restrictions. Use account invitations with the access needed for the project. Do not send passwords, API secrets or card details in the enquiry form or ordinary email.</p>
      <h2>Reviews, launch and handover</h2><p>Agree review dates, included revisions, dependencies on your content or approvals, and how changes affect the schedule. The handover should identify hosting responsibility, source files, domain ownership, licenses, maintenance and access removal. Ongoing support and any response commitments must be agreed separately.</p>
      <h2>Personal information in a client site</h2><p>If a project processes customer information, agree the relevant roles, processing instructions, providers, access controls, retention and any required data-processing terms before those features launch.</p>
      <h2>Cancellation</h2><p>See <a href="refunds.html">Cancellation & refunds</a>. Mandatory consumer rights take precedence over any conflicting project term.</p>`,
  },
  'refunds.html': {
    title: 'Cancellation & refunds',
    body: `${identityNote}<h2>No online purchases</h2><p>This website has no checkout or payment collection. An enquiry alone creates no charge. Cancellation and refund arrangements for commissioned services must be stated in the written proposal before payment.</p>
      <h2>How to request a cancellation</h2><p>Email ${contact} with your project reference, the work you want stopped and the relevant invoice details. Do not email full card or bank-account information. Ask for a written account of completed work, approved third-party costs and any unused advance payment.</p>
      <h2>Work and payments</h2><p>Any deduction for completed work or non-recoverable costs must be permitted by the agreement and applicable law. Do not assume that a deposit is automatically non-refundable. The amount due, refund method and applicable deadline should be confirmed in writing. This page does not impose a blanket “no refunds” rule.</p>
      <h2>Consumer rights and problems</h2><p>Any mandatory cancellation, cooling-off, refund or service-quality rights remain available. Whether work can start during a cancellation period, and what consent is needed, depends on the applicable law and contract. Those details cannot be finalized until the relevant jurisdiction is confirmed.</p>
      <p>If work is disputed or the studio cannot continue, raise the issue through the same contact address so that the work, remedy and any balance can be reviewed. This page does not limit other remedies available under applicable law.</p>`,
  },
  'accessibility.html': {
    title: 'Accessibility',
    body: `<h2>Our approach</h2><p>The site is designed with WCAG 2.2 Level AA as a review guide. This is not an independent certification or a claim of complete conformance.</p>
      <h2>Features you can use</h2><ul><li>Keyboard navigation, visible focus, a skip link, labelled form fields and inline errors.</li><li>Browser zoom and responsive layouts, with readable text in both palettes.</li><li>A reduced-motion version without pinned scenes or animated backgrounds, plus a pause control for the moving contact artwork.</li><li>Text alternatives for meaningful illustrations. Decorative Canvas artwork does not carry essential instructions.</li></ul>
      <h2>Known limitations</h2><p>The enquiry form requires JavaScript, an internet connection and a successful spam-protection check. If Turnstile cannot complete or you encounter another barrier, email the studio directly. Testing covers browser keyboard operation, responsive layouts, text contrast and reduced motion; a comprehensive assistive-technology and real-device audit has not been completed.</p>
      <h2>Report a barrier</h2><p>Email ${contact} with the page, the task you were trying to complete, and your browser or assistive technology if you wish to share it. Ask for an alternative format or a direct way to discuss your project.</p>`,
  },
  'security.html': {
    title: 'Security reporting',
    body: `<h2>Report a problem privately</h2><p>Email ${contact}, or use <a href="https://github.com/Minecraft-paper/swiftworks/security/advisories/new">GitHub’s private vulnerability report</a>, with the affected URL or file, likely impact and the smallest safe reproduction. Do not include passwords or personal data, and do not publish an exploitable issue before contacting the studio.</p>
      <h2>Scope</h2><p>This channel covers SwiftWorks’ website and source repository. It does not authorize disruptive testing, access to another person’s information, or tests of Cloudflare, Google or other third-party systems. No bounty, reward or guaranteed response time is offered.</p>
      <h2>Website data</h2><p>The enquiry endpoint validates submissions, verifies Turnstile on the server, limits repeated requests and stores enquiries in a private Cloudflare D1 database before notifying the studio. No public enquiry-list or database-read route is provided. The application has no customer login, uploads or payments. See the <a href="privacy.html">privacy notice</a> for details.</p>`,
  },
};
