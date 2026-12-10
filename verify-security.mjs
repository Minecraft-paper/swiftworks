import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { publicFiles, assertPublicFiles } from './site-manifest.mjs';
import { securityHeaders } from './site-security.mjs';
import { validateProjectBrief, buildProjectDraft } from './src/enquiry.js';

const worker = (await import('./build/_worker.js?' + Date.now())).default;
assertPublicFiles(JSON.parse(await fs.readFile('public-files.json', 'utf8')));
for (const bad of ['.env', '../private.json', 'src/main.js', 'verification/ascii-fixture.html', 'prototypes/strokes-c/gl.js']) {
  assert.throws(() => assertPublicFiles([...publicFiles, bad]));
  assert.throws(() => assertPublicFiles([bad, ...publicFiles.slice(1)]));
}
assert.throws(() => assertPublicFiles([...publicFiles, publicFiles[0]]));
for (const [vendored, installed] of [
  ['gsap.min.js', 'gsap/dist/gsap.min.js'],
  ['ScrollTrigger.min.js', 'gsap/dist/ScrollTrigger.min.js'],
  ['lenis.mjs', 'lenis/dist/lenis.mjs'],
  ['lenis.css', 'lenis/dist/lenis.css'],
]) {
  assert.deepEqual(await fs.readFile('src/vendor/' + vendored), await fs.readFile('node_modules/' + installed), vendored + ': run npm ci --ignore-scripts, synchronize the bundled distribution files, then retest');
}

let inlineHashes = 0;
for (const file of publicFiles) {
  const response = await worker.fetch(new Request('https://swiftworks.pages.dev/' + (file === 'index.html' ? '' : file)));
  assert.equal(response.status, 200, file);
  const headers = response.headers;
  const csp = headers.get('Content-Security-Policy');
  const scriptPolicy = csp.split(';').find(value => value.trim().startsWith('script-src '));
  assert.ok(!scriptPolicy.includes('unsafe-inline') && !scriptPolicy.includes('unsafe-eval'));
  for (const expected of ["default-src 'none'", "script-src-attr 'none'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'", "frame-src 'none'", "form-action 'none'"]) assert.ok(csp.includes(expected), file + expected);
  assert.equal(headers.get('X-Frame-Options'), 'DENY');
  assert.equal(headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(headers.get('Strict-Transport-Security'), 'max-age=31536000');
  assert.equal(headers.get('Cross-Origin-Resource-Policy'), 'same-origin');
  assert.equal(headers.get('Cross-Origin-Opener-Policy'), 'same-origin');
  assert.equal(headers.get('Access-Control-Allow-Origin'), null);
  assert.equal(headers.get('Set-Cookie'), null);
  if (file.endsWith('.html')) {
    const html = await response.text();
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\bsrc=/.test(match[1])) continue;
      const hash = createHash('sha256').update(match[2]).digest('base64');
      assert.ok(csp.includes(`'sha256-${hash}'`), file + ' inline bootstrap hash');
      inlineHashes++;
    }
    assert.ok(!/\son\w+\s*=|<iframe\b|<form[^>]+action=["']https?:/i.test(html));
    assert.ok(!/cloudflareinsights|googletagmanager|google-analytics|fbq\(/i.test(html));
    for (const script of html.matchAll(/<script[^>]+src="([^"]+)"/g)) assert.ok(!/^https?:/.test(script[1]));
  }
}

const privatePaths = ['.env', '.env.local', '.git/config', 'AGENTS.md', 'DESIGN.md', 'package.json', 'package-lock.json', 'README.md', 'SECURITY.md', 'policies.mjs', 'site-manifest.mjs', 'site-security.mjs', 'verify-security.mjs', 'build/_worker.js', 'deployment-result.json', 'src/main.js', 'main.js.map', 'qa-full/', 'qa-ascii/', 'strokes-c/', 'prototypes/strokes-c/index.template.html'];
for (const file of privatePaths) assert.equal((await worker.fetch(new Request('https://swiftworks.pages.dev/' + (file === 'index.html' ? '' : file)))).status, 404, file);
for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
  const response = await worker.fetch(new Request('https://swiftworks.pages.dev/', { method }));
  assert.equal(response.status, 405, method);
  assert.equal(response.headers.get('Allow'), 'GET, HEAD');
  assert.equal(response.headers.get('X-Frame-Options'), 'DENY');
}
const malformed = await worker.fetch(new Request('https://swiftworks.pages.dev/%ZZ'));
assert.equal(malformed.status, 400);
assert.ok(!(await malformed.text()).includes('Error:'));
await Promise.all(Array.from({length:20},async(_,index)=>{
  const file=publicFiles[index%publicFiles.length];
  const response=await worker.fetch(new Request('https://swiftworks.pages.dev/'+(file==='index.html'?'':file)));
  assert.equal(response.status,200);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),await fs.readFile('dist/'+file));
}));

const valid = { name: 'Amina & Co.', email: 'hello@example.com', brief: 'A simple shop.\nPlease explain the next steps.' };
assert.deepEqual(validateProjectBrief(valid), {});
for (const [field, value] of [['name', ''], ['name', 'x'.repeat(101)], ['name', 'A\r\nBcc: attacker@example.com'], ['email', ''], ['email', 'bad address'], ['email', 'x'.repeat(255)], ['email', 'hello@example.com\nBcc:attacker@example.com'], ['brief', ' '], ['brief', 'x'.repeat(5001)], ['brief', 'hello\u0000world'], ['brief', '\uD800']]) {
  const input = { ...valid, [field]: value };
  assert.ok(validateProjectBrief(input)[field], field);
  assert.throws(() => buildProjectDraft(input));
}
const attackText = '<img src=x onerror=alert(1)> &bcc=attacker@example.com\nSubject: injected';
const draft = new URL(buildProjectDraft({ ...valid, name: 'Studio 👋', brief: attackText }));
assert.equal(draft.protocol, 'mailto:');
assert.equal(draft.pathname, 'goodworksbyswiftworks@gmail.com');
assert.equal(draft.searchParams.get('cc'), null);
assert.equal(draft.searchParams.get('subject'), 'SwiftWorks project brief');
assert.equal(draft.searchParams.get('bcc'), null);
assert.deepEqual([...draft.searchParams.keys()], ['subject', 'body']);
assert.ok(draft.searchParams.get('body').endsWith(attackText));
assert.ok(!buildProjectDraft({ ...valid, brief: attackText }).includes('<img'));

const securityText = await fs.readFile('dist/.well-known/security.txt', 'utf8');
assert.match(securityText, /^Contact: mailto:goodworksbyswiftworks@gmail.com/m);
const expires = new Date(securityText.match(/^Expires: (.+)$/m)[1]);
assert.ok(expires > new Date() && expires < new Date(Date.now() + 366 * 86400000));
assert.match(securityText, /^Canonical: https:\/\/swiftworks.pages.dev\/\.well-known\/security.txt$/m);
for (const page of ['privacy', 'cookies', 'terms', 'refunds', 'project-policy', 'accessibility', 'security', 'policies']) {
  assert.ok((await fs.readFile('dist/' + page + '.html', 'utf8')).includes('goodworksbyswiftworks@gmail.com'));
}
const home = await fs.readFile('dist/index.html', 'utf8');
const hello = home.match(/<div><p>Say hello<\/p>(.*?)<\/div>/)[1];
assert.equal((hello.match(/mailto:/g) || []).length, 1);
assert.ok(hello.includes('goodworksbyswiftworks@gmail.com'));
assert.ok(!/type="checkbox"[^>]*checked/.test(home));
assert.ok((await fs.readFile('dist/cookies.html', 'utf8')).includes('data-clear-preference'));

const secretPattern = '(gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----|sk_live_[A-Za-z0-9]{16,})';
const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
let history = { status: 'not checked: no repository metadata', commits: 0 };
if (top.status === 0 && path.resolve(top.stdout.trim()) === process.cwd()) {
  const refs = spawnSync('git', ['rev-list', '--all'], { encoding: 'utf8' });
  assert.equal(refs.status, 0);
  const commits = refs.stdout.trim().split(/\s+/).filter(Boolean);
  for (const sha of commits) {
    const scan = spawnSync('git', ['grep', '-I', '-l', '-E', '-e', secretPattern, sha, '--', '.'], { encoding: 'utf8' });
    assert.ok(scan.status === 0 || scan.status === 1, 'Git history scan failed');
    assert.equal(scan.status, 1, 'Credential pattern found; review file paths: ' + scan.stdout.trim());
  }
  history = { status: 'no credential-pattern matches', commits: commits.length };
}
// Pattern checks are a safeguard, not proof that every possible secret is absent.
await fs.mkdir('verification', { recursive: true });
await fs.writeFile('verification/security-checks.json', JSON.stringify({ publicFiles: publicFiles.length, privateRoutes: privatePaths.length, inlineHashes, headers: 'passed', manifest: 'passed', draftValidation: 'passed', history }, null, 2));
console.log(`PASS: security headers, ${privatePaths.length} private routes, CSP hashes, manifest, email encoding, policies and ${history.commits} history commits.`);
