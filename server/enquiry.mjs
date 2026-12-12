import { validateProjectBrief } from '../src/enquiry.js';

const enquiryOrigin = 'https://swiftworks.pages.dev';
const enquiryAction = 'project_enquiry';
const enquiryMaxBytes = 24000;
const enquiryJson = (status, message, headers, extra = {}) => Response.json(
  { ok: status < 300, message, ...extra },
  { status, headers: { ...headers, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
);

async function enquiryText(message, maximum = enquiryMaxBytes) {
  if (Number(message.headers.get('Content-Length')) > maximum) throw new RangeError();
  const reader = message.body?.getReader();
  if (!reader) throw new SyntaxError();
  const chunks = []; let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maximum) { await reader.cancel(); throw new RangeError(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

async function enquiryHash(value, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)))].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function enquiryLimit(db, key, maximum, seconds, now) {
  const row = await db.prepare(`INSERT INTO enquiry_limits(key,hits,expires) VALUES(?,1,?)
    ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,
    expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
    WHERE expires<=? OR hits<? RETURNING hits`).bind(key, now + seconds, now, now, now, maximum).first();
  return !!row;
}

export async function handleEnquiry(request, env, ctx, headers, fetcher = fetch) {
  const reply = (status, message, extra) => enquiryJson(status, message, headers, extra);
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST', 'Cache-Control': 'no-store' } });
  if (request.headers.get('Origin') !== enquiryOrigin || request.headers.get('Sec-Fetch-Site') === 'cross-site') return reply(403, 'Please send this form from the SwiftWorks website.');
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) return reply(415, 'Send the enquiry as JSON.');
  if (!env?.TURNSTILE_SECRET || !env.ENQUIRY_SALT || !env.FORM_ENDPOINT || !env.ENQUIRIES) return reply(503, 'The form is temporarily unavailable. Please email the studio directly.');
  let data;
  try { data = JSON.parse(await enquiryText(request)); }
  catch (error) { return reply(error instanceof RangeError ? 413 : 400, 'The form could not be read. Keep your brief under 5,000 characters.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data) || ['name', 'email', 'brief', 'token', 'requestId'].some(key => typeof data[key] !== 'string')) return reply(400, 'Please complete all fields.');
  if (data.website) return reply(403, 'The enquiry could not be accepted. Please email the studio if this continues.');
  const errors = validateProjectBrief(data);
  if (Object.keys(errors).length) return reply(422, 'Check the highlighted fields.', { errors });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.requestId)) return reply(400, 'Refresh this page before trying again.');
  if (!data.token || data.token.length > 2048) return reply(403, 'Complete the spam-protection check and try again.');
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return reply(503, 'The form is temporarily unavailable. Please try again shortly.');
  const now = Math.floor(Date.now() / 1000), db = env.ENQUIRIES;
  const fields = { name: data.name.trim(), email: data.email.trim(), brief: data.brief.trim() };
  try {
    const ipKey = await enquiryHash('ip:' + ip, env.ENQUIRY_SALT);
    if (!await enquiryLimit(db, 'attempt:' + ipKey, 8, 600, now)) return enquiryJson(429, 'Too many attempts. Please wait 10 minutes before trying again.', { ...headers, 'Retry-After': '600' });
    let verification;
    try {
      const response = await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: data.token, remoteip: ip }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error('verification_unavailable');
      verification = await response.json();
    } catch { return reply(503, 'Spam protection is temporarily unavailable. Please try again.'); }
    if (verification.success !== true || verification.action !== enquiryAction || verification.hostname !== 'swiftworks.pages.dev') return reply(403, 'The spam-protection check expired or failed. Please complete it again.');
    const tokenHash = await enquiryHash('token:' + data.token, env.ENQUIRY_SALT);
    const used = await db.prepare('INSERT OR IGNORE INTO enquiry_tokens(hash,expires) VALUES(?,?)').bind(tokenHash, now + 600).run();
    if (used.meta.changes !== 1) return reply(403, 'This verification has already been used. Please complete a new check.');
    const payloadHash = await enquiryHash(JSON.stringify(fields), env.ENQUIRY_SALT);
    const existing = await db.prepare('SELECT payload_hash,status,updated_at FROM enquiries WHERE id=?').bind(data.requestId).first();
    if (existing && existing.payload_hash !== payloadHash) return reply(409, 'The form changed. Refresh the page before sending a new enquiry.');
    if (existing?.status === 'sent') return reply(200, 'Your enquiry has been sent. Thank you — we’ll reply to the email you provided.');
    if (existing && ['sending', 'uncertain'].includes(existing.status)) return reply(409, 'Your enquiry is saved, but delivery is still being confirmed. Please email us before sending it again.');
    const emailKey = await enquiryHash('email:' + fields.email.toLowerCase(), env.ENQUIRY_SALT);
    if (!await enquiryLimit(db, 'send-ip:' + ipKey, 3, 3600, now) || !await enquiryLimit(db, 'send-email:' + emailKey, 3, 86400, now)) return enquiryJson(429, 'You’ve sent several enquiries recently. Please email the studio or try again later.', { ...headers, 'Retry-After': '3600' });
    const claim = await db.prepare(`INSERT INTO enquiries(id,payload_hash,name,email,brief,status,created_at,updated_at) VALUES(?,?,?,?,?,'sending',?,?)
      ON CONFLICT(id) DO UPDATE SET status='sending',updated_at=excluded.updated_at WHERE enquiries.status='failed' RETURNING id`).bind(data.requestId, payloadHash, fields.name, fields.email, fields.brief, now, now).first();
    if (!claim) return reply(409, 'This enquiry is already being sent. Please wait.');
    // Preserve the enquiry if an upstream timeout leaves email delivery uncertain.
    const escape = value => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    let delivered = false, uncertain = true, deliveryError = '';
    try {
      const response = await fetcher(env.FORM_ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Referer: enquiryOrigin + '/', Origin: enquiryOrigin },
        body: new URLSearchParams({ name: escape(fields.name), email: fields.email, message: escape(fields.brief), reference: data.requestId, _subject: 'SwiftWorks project enquiry', _replyto: fields.email, _template: 'table', _captcha: 'false', _url: enquiryOrigin + '/' }),
        signal: AbortSignal.timeout(18000),
      });
      const text = await enquiryText(response, 65536);
      const json = (response.headers.get('Content-Type') || '').includes('application/json');
      const result = json ? JSON.parse(text) : null;
      // A 200 error page is not a receipt: require the provider's explicit acknowledgement.
      const receipt = /<h1>\s*Thanks!\s*<\/h1>\s*<p>\s*The form was submitted successfully\./i.test(text);
      delivered = response.ok && (json ? result.success === true || result.success === 'true' : receipt);
      uncertain = response.status >= 500 || (response.ok && !json && !receipt);
      if (!delivered) deliveryError = JSON.stringify({ status: response.status, message: typeof result?.message === 'string' ? result.message.slice(0, 300) : 'Provider did not confirm acceptance.' });
    } catch { deliveryError = 'Delivery timed out or returned an unreadable response.'; }
    await db.prepare('UPDATE enquiries SET status=?,delivery_error=?,updated_at=? WHERE id=?').bind(delivered ? 'sent' : uncertain ? 'uncertain' : 'failed', deliveryError || null, now, data.requestId).run();
    const cleanup = db.batch([
      db.prepare('DELETE FROM enquiry_tokens WHERE hash IN (SELECT hash FROM enquiry_tokens WHERE expires<? LIMIT 100)').bind(now),
      db.prepare('DELETE FROM enquiry_limits WHERE key IN (SELECT key FROM enquiry_limits WHERE expires<? LIMIT 100)').bind(now),
      db.prepare('DELETE FROM enquiries WHERE id IN (SELECT id FROM enquiries WHERE created_at<? LIMIT 50)').bind(now - 90 * 86400),
    ]).catch(() => console.warn(JSON.stringify({ event: 'enquiry_cleanup_failed' })));
    if (ctx?.waitUntil) ctx.waitUntil(cleanup); else await cleanup;
    if (!delivered) return reply(502, 'Your enquiry is saved securely, but email delivery could not be confirmed. Please email the studio directly if you need an immediate reply.');
    console.log(JSON.stringify({ event: 'enquiry_sent', reference: data.requestId }));
    return reply(201, 'Your enquiry has been sent. Thank you — we’ll reply to the email you provided.');
  } catch {
    console.error(JSON.stringify({ event: 'enquiry_unavailable', reference: data.requestId }));
    return reply(503, 'We couldn’t confirm your enquiry. Your entries are still here; please try again shortly or email the studio.');
  }
}
