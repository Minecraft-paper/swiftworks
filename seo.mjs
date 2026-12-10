export const site = {
  url: 'https://swiftworks.pages.dev/',
  name: 'SwiftWorks',
  title: 'Custom Website Design & Development | SwiftWorks',
  description: 'SwiftWorks designs and builds custom websites for small businesses, founders and independent brands, from the first idea through development, launch and support.',
  email: 'goodworksbyswiftworks@gmail.com',
  googleSiteVerification: '1xOIW1K0aNuEI6aSJDQOXFBJF4FYDz6hE9QNzqlTGxc',
  sameAs: [
    'https://www.instagram.com/goodworksbyswiftworks',
    'https://www.facebook.com/profile.php?id=61596966401387',
  ],
};

export const pageDescriptions = {
  'policies.html': 'Read SwiftWorks privacy, terms, project, cancellation, accessibility and security information, and find out how to contact the studio.',
  'privacy.html': 'How SwiftWorks handles enquiries, email correspondence and website preferences, plus how to request access, correction or deletion of your information.',
  'cookies.html': 'Find out which browser preferences SwiftWorks saves, how hosting security may use cookies, and how to reset your theme choice.',
  'terms.html': 'Terms for using the SwiftWorks website, contacting the studio, responsible use and agreeing a custom website project.',
  'project-policy.html': 'How SwiftWorks website projects are scoped and agreed, including fees, content, ownership, reviews, launch, handover and support.',
  'refunds.html': 'How to discuss cancellation, completed work, approved costs and refunds for a commissioned SwiftWorks website project.',
  'accessibility.html': 'SwiftWorks website accessibility features, known limitations and how to report a barrier or request another way to contact the studio.',
  'security.html': 'How to report a security issue privately to SwiftWorks, the scope of this reporting channel and how to share a safe reproduction.',
  'credits.html': 'Credits and licence information for SwiftWorks original illustrations, locally hosted fonts, animation libraries and design references.',
};

const services = [
  { id: 'website-design', name: 'Website design', serviceType: 'Custom website design', description: 'Custom page layouts, clear navigation and a visual identity that helps customers understand your business and find their next step.' },
  { id: 'web-development', name: 'Web development', serviceType: 'Responsive web development', description: 'Responsive websites built around the pages and features your business needs, with care for accessibility across phones, tablets and desktop.' },
  { id: 'launch-support', name: 'Launch & support', serviceType: 'Website launch and support', description: 'Final checks, a considered handover, and ongoing help agreed around what you need.' },
];

function structuredData() {
  const organization = site.url + '#organization';
  const website = site.url + '#website';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': organization, name: site.name, url: site.url, description: site.description, email: site.email, sameAs: site.sameAs },
      { '@type': 'WebSite', '@id': website, name: site.name, url: site.url, inLanguage: 'en', publisher: { '@id': organization } },
      { '@type': 'WebPage', '@id': site.url + '#webpage', url: site.url, name: site.title, description: site.description, inLanguage: 'en', isPartOf: { '@id': website }, about: { '@id': organization }, mainEntity: services.map(service => ({ '@id': site.url + '#' + service.id })) },
      ...services.map(service => ({ '@type': 'Service', '@id': site.url + '#' + service.id, name: service.name, serviceType: service.serviceType, description: service.description, url: site.url + '#services', provider: { '@id': organization } })),
    ],
  };
}

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function seoTags(title, description, page = '') {
  const canonical = new URL(page, site.url).href;
  const notFound = page === '404.html';
  const image = site.url + 'share.jpg';
  const imageAlt = 'Original SwiftWorks seascape illustration with an ivory sail and birds flying toward the dawn.';
  const schema = page === '' ? '<script type="application/ld+json">' + JSON.stringify(structuredData()).replace(/</g, '\\u003c') + '</script>' : '';
  return `<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="${notFound ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
${page === '' ? `<meta name="google-site-verification" content="${escapeHtml(site.googleSiteVerification)}">` : ''}
${notFound ? '' : `<link rel="canonical" href="${escapeHtml(canonical)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="SwiftWorks">
<meta property="og:url" content="${escapeHtml(canonical)}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1119">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${imageAlt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${imageAlt}">
${schema}`;
}
