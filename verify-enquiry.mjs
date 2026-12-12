import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { handleEnquiry } from './server/enquiry.mjs';
import { securityHeaders } from './site-security.mjs';

const schema = await fs.readFile('server/enquiries.sql', 'utf8');
function fixture() {
  const sqlite = new DatabaseSync(':memory:'); sqlite.exec(schema);
  const db = {
    prepare(sql) { return { bind(...params) { const statement = sqlite.prepare(sql); return {
      async first() { return statement.get(...params) ?? null; },
      async run() { const result = statement.run(...params); return { meta: { changes: Number(result.changes) } }; },
    }; } }; },
    async batch(statements) { return Promise.all(statements.map(statement => statement.run())); },
  };
  return { sqlite, env: { ENQUIRIES: db, TURNSTILE_SECRET: 'test-secret', ENQUIRY_SALT: 'test-hash-salt', DELIVERY_SECRET: 'test-relay-key', FORM_ENDPOINT: 'https://script.google.com/macros/s/test-relay/exec' } };
}
const body = () => ({ name: 'Amina & Co.', email: 'hello@example.com', brief: 'A website for our shop.\nPlease explain the next steps.', website: '', requestId: crypto.randomUUID(), token: crypto.randomUUID() });
const request = (data = body(), headers = {}) => new Request('https://swiftworks.pages.dev/api/enquiry', { method: 'POST', headers: { Origin: 'https://swiftworks.pages.dev', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.10', ...headers }, body: typeof data === 'string' ? data : JSON.stringify(data) });
let deliveries = [], checks = 0;
const success = async (url, options) => {
  if (url.includes('/siteverify')) return Response.json({ success: true, action: 'project_enquiry', hostname: 'swiftworks.pages.dev' });
  assert.equal(options.headers['Content-Type'], 'application/json');
  const envelope = JSON.parse(options.body);
  assert.equal(envelope.signature, createHmac('sha256', 'test-relay-key').update('relay:' + envelope.payload).digest('hex'));
  assert.ok(!options.body.includes('test-relay-key'), 'the relay secret must never be transmitted');
  const payload = JSON.parse(envelope.payload);
  assert.ok(Math.abs(Date.now() / 1000 - payload.timestamp) < 10);
  deliveries.push(payload);
  return Response.json({ success: true, confirmation: 'sent' });
};
async function run(data, env, expected, fetcher = success, headers = {}) {
  const response = await handleEnquiry(request(data, headers), env, null, securityHeaders(), fetcher);
  assert.equal(response.status, expected, await response.clone().text());
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff'); checks++;
  return response;
}
let { env, sqlite } = fixture(), data = body();
await run(data, env, 201);
assert.equal(deliveries.length, 1);
assert.equal(deliveries[0].name, 'Amina & Co.');
assert.equal(deliveries[0].email, data.email);
assert.equal(deliveries[0].brief, data.brief);
assert.equal(sqlite.prepare('SELECT status FROM enquiries WHERE id=?').get(data.requestId).status, 'sent');
await run({ ...data, token: crypto.randomUUID() }, env, 200);
assert.equal(deliveries.length, 1, 'retry must not send a second email');
await run({ ...data, token: crypto.randomUUID(), brief: 'Changed brief' }, env, 409);
await run({ ...body(), token: data.token }, env, 403, success);
assert.equal(deliveries.length, 1, 'replayed token must not deliver');

for (const [overrides, expected] of [
  [{ name: '' }, 422], [{ email: 'bad address' }, 422], [{ email: 'x\r\nBcc:attacker@example.com' }, 422],
  [{ email: 'a<img>@example.com' }, 422], [{ brief: 'x'.repeat(5001) }, 422], [{ brief: '\uD800' }, 422],
  [{ website: 'bot-filled' }, 403], [{ token: '' }, 403], [{ token: 'x'.repeat(2049) }, 403],
  [{ requestId: 'not-a-uuid' }, 400], [{ name: {} }, 400],
]) await run({ ...body(), ...overrides }, fixture().env, expected);
await run('bad JSON', fixture().env, 400);
await run('x'.repeat(25000), fixture().env, 413);
await run(body(), fixture().env, 403, success, { Origin: 'https://attacker.example' });
await run(body(), fixture().env, 403, success, { 'Sec-Fetch-Site': 'cross-site' });
await run(body(), fixture().env, 415, success, { 'Content-Type': 'text/plain' });
await run(body(), {}, 503);
for (const verification of [
  { success: false }, { success: 'true', hostname: 'swiftworks.pages.dev', action: 'project_enquiry' },
  { success: true, hostname: 'localhost', action: 'project_enquiry' },
  { success: true, hostname: 'swiftworks.pages.dev', action: 'signup' },
]) await run(body(), fixture().env, 403, async () => Response.json(verification));
await run(body(), fixture().env, 503, async () => { throw new Error('verification timeout'); });

({ env } = fixture());
let verificationCalls = 0;
const invalidToken = async () => { verificationCalls++; return Response.json({ success: false }); };
for (let i = 0; i < 8; i++) await run(body(), env, 403, invalidToken);
const throttled = await run(body(), env, 429, invalidToken);
assert.equal(throttled.headers.get('Retry-After'), '600');
assert.equal(verificationCalls, 8);
({ env } = fixture());
for (let i = 0; i < 3; i++) await run(body(), env, 201);
await run(body(), env, 429);

({ env, sqlite } = fixture()); data = body();
await run(data, env, 502, async (url, options) => url.includes('/siteverify') ? success(url, options) : Response.json({ success: false, message: 'Delivery is not configured.' }));
assert.equal(sqlite.prepare('SELECT status FROM enquiries WHERE id=?').get(data.requestId).status, 'failed');
await run({ ...data, token: crypto.randomUUID() }, env, 201);
({ env, sqlite } = fixture()); data = body();
await run(data, env, 502, async (url, options) => { if (url.includes('/siteverify')) return success(url, options); throw new Error('delivery timeout'); });
assert.equal(sqlite.prepare('SELECT status FROM enquiries WHERE id=?').get(data.requestId).status, 'uncertain');
await run({ ...data, token: crypto.randomUUID() }, env, 409);

({ env, sqlite } = fixture()); data = body();
const before = deliveries.length;
const responses = await Promise.all([run(data, env, 201), run({ ...data, token: crypto.randomUUID() }, env, 409)]);
assert.equal(deliveries.length, before + 1, 'concurrent duplicate sends only once');
assert.equal(responses.length, 2);

({ env, sqlite } = fixture()); data = body();
await run(data, env, 502, async (url, options) => url.includes('/siteverify') ? success(url, options) : Response.json({ success: false, message: 'Rate limit exceeded.' }, { status: 429 }));
assert.equal(JSON.parse(sqlite.prepare('SELECT delivery_error FROM enquiries WHERE id=?').get(data.requestId).delivery_error).status, 429);
({ env, sqlite } = fixture()); data = body();
await run(data, env, 502, async (url, options) => url.includes('/siteverify') ? success(url, options) : new Response('<h1>Error</h1><p>Not activated.</p>', { headers: { 'Content-Type': 'text/html' } }));
assert.equal(sqlite.prepare('SELECT status FROM enquiries WHERE id=?').get(data.requestId).status, 'uncertain');
await run(body(), fixture().env, 502, async (url, options) => url.includes('/siteverify') ? success(url, options) : new Response('x'.repeat(65537)));
for (const result of [{ success: 'true' }, { success: false, uncertain: true, message: 'Mail service timeout.' }]) {
  ({ env, sqlite } = fixture()); data = body();
  await run(data, env, 502, async (url, options) => url.includes('/siteverify') ? success(url, options) : Response.json(result));
  assert.equal(sqlite.prepare('SELECT status FROM enquiries WHERE id=?').get(data.requestId).status, 'uncertain');
  await run({ ...data, token: crypto.randomUUID() }, env, 409);
}
for (const confirmation of ['failed', 'uncertain']) {
  ({ env, sqlite } = fixture()); data = body(); let relayCalls = 0;
  const partialDelivery = async (url, options) => {
    if (url.includes('/siteverify')) return success(url, options);
    relayCalls++; return Response.json({ success: true, confirmation });
  };
  await run(data, env, 201, partialDelivery);
  const row = sqlite.prepare('SELECT status,delivery_error FROM enquiries WHERE id=?').get(data.requestId);
  assert.equal(row.status, 'sent');
  assert.equal(JSON.parse(row.delivery_error).confirmation, confirmation);
  await run({ ...data, token: crypto.randomUUID() }, env, 200, partialDelivery);
  assert.equal(relayCalls, 1, 'confirmation failure must not resend the enquiry');
}

const worker = (await import('./build/_worker.js')).default;
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = success;
  assert.equal((await worker.fetch(request(body()), fixture().env)).status, 201);
  for (const method of ['GET', 'HEAD', 'DELETE', 'OPTIONS']) assert.equal((await worker.fetch(new Request('https://swiftworks.pages.dev/api/enquiry', { method }), fixture().env)).status, 405);
  for (const path of ['server/enquiry.mjs', 'server/enquiries.sql', 'google-apps-script/enquiry-relay.gs', '.env.enquiry.json']) assert.equal((await worker.fetch(new Request('https://swiftworks.pages.dev/' + path))).status, 404);
} finally { globalThis.fetch = originalFetch; }
await fs.writeFile('verification/enquiry-checks.json', JSON.stringify({ checks, delivery: 'mock provider', replay: 'rejected', duplicates: 'one email', rateLimits: 'passed', privateRoutes: '404', validation: 'passed', failurePersistence: 'passed' }, null, 2));
console.log(`PASS: ${checks} enquiry cases, real SQLite statements, Turnstile action/hostname checks, replay protection, limits, duplicate handling and delivery failures.`);
