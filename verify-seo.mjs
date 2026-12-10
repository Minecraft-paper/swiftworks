import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { publicFiles } from './site-manifest.mjs';
import { site, seoTags } from './seo.mjs';

const worker = (await import('./build/_worker.js')).default;
const meta = (html, key) => html.match(new RegExp('<meta (?:name|property)="' + key + '" content="([^"]*)"'))?.[1];
const canonical = html => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const titles = new Set(), descriptions = new Set(), pages = [];
for (const file of publicFiles.filter(file => file.endsWith('.html'))) {
  const html = await fs.readFile('dist/' + file, 'utf8');
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  const description = meta(html, 'description');
  assert.ok(!titles.has(title), file + ': unique title');
  assert.ok(description?.trim() && !descriptions.has(description), file + ': nonempty, unique description');
  titles.add(title); descriptions.add(description);
  const robots = meta(html, 'robots');
  if (file === '404.html') {
    assert.ok(robots.includes('noindex'));
    assert.equal(canonical(html), undefined);
  } else {
    const url = new URL(file === 'index.html' ? '' : file, site.url).href;
    assert.equal(canonical(html), url);
    assert.equal(meta(html, 'og:url'), url);
    assert.ok(!robots.includes('noindex'));
  }
  assert.equal(meta(html, 'og:site_name'), site.name);
  assert.equal(meta(html, 'og:image'), site.url + 'share.jpg');
  assert.equal(meta(html, 'og:image:width'), '1119');
  assert.equal(meta(html, 'og:image:height'), '630');
  assert.ok(meta(html, 'og:image:alt').length > 20);
  assert.equal(meta(html, 'twitter:image'), meta(html, 'og:image'));
  assert.equal(meta(html, 'twitter:title'), title);
  assert.ok(!/href="index\.html(?:["#])/.test(html), file + ': canonical homepage links');
  pages.push({file, title, description, canonical: canonical(html), robots});
}
const home = await fs.readFile('dist/index.html', 'utf8');
const schema = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.equal(schema['@context'], 'https://schema.org');
const graph = schema['@graph'];
assert.equal(graph.length, 6);
assert.equal(new Set(graph.map(node => node['@id'])).size, graph.length);
const organization = graph.find(node => node['@type'] === 'Organization');
assert.equal(organization.email, site.email);
assert.deepEqual(organization.sameAs, site.sameAs);
assert.equal(graph.find(node => node['@type'] === 'WebSite').url, site.url);
const services = graph.filter(node => node['@type'] === 'Service');
assert.equal(services.length, 3);
for (const service of services) assert.ok(home.includes(service.name.replaceAll('&', '&amp;')));
assert.ok(!JSON.stringify(schema).match(/aggregateRating|reviewCount|PostalAddress/));
const escaped = seoTags('A "quote" & <test>', 'Description with "quotes" & <markup>', 'privacy.html');
assert.ok(escaped.includes('&quot;quote&quot; &amp; &lt;test&gt;'));
assert.ok(!escaped.includes('<test>') && !escaped.includes('<markup>'));

for (const method of ['GET', 'HEAD']) {
  const redirect = await worker.fetch(new Request(site.url + 'index.html?utm_source=instagram', {method}));
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('Location'), '/?utm_source=instagram');
  assert.equal(await redirect.text(), '');
  assert.equal(redirect.headers.get('X-Content-Type-Options'), 'nosniff');
}
const sitemap = await fs.readFile('dist/sitemap.xml', 'utf8');
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
assert.equal(new Set(urls).size, urls.length);
assert.equal(urls.length, pages.length - 1);
for (const url of urls) {
  const response = await worker.fetch(new Request(url));
  assert.equal(response.status, 200, url);
  assert.equal(canonical(await response.text()), url);
}
assert.ok((await fs.readFile('dist/robots.txt', 'utf8')).includes('Sitemap: ' + site.url + 'sitemap.xml'));
await fs.writeFile('verification/seo-checks.json', JSON.stringify({pages, schemaNodes: graph.length, services: services.length, sitemapUrls: urls.length, redirects: 'passed'}, null, 2));
console.log(`PASS: ${pages.length} page metadata checks, six linked schema nodes, sitemap URLs and canonical redirect.`);
