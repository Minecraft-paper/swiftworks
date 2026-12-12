import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { createHmac, randomUUID } from 'node:crypto';

// Exercise the deployed relay source against small Apps Script service adapters.
const source = await fs.readFile('google-apps-script/enquiry-relay.gs', 'utf8');
const secret = 'test-private-relay-key';
let quota = 100, busy = false, mailFailure = false, confirmationFailure = false, unlocked = 0;
const properties = new Map([['DELIVERY_SECRET', secret]]), cache = new Map(), messages = [];
const context = vm.createContext({
  PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties.get(key), setProperty: (key, value) => properties.set(key, value) }) },
  Utilities: {
    Charset: { UTF_8: 'UTF-8' }, getUuid: randomUUID,
    computeHmacSha256Signature: (value, key) => [...createHmac('sha256', key).update(value).digest()].map(byte => byte > 127 ? byte - 256 : byte),
    newBlob: (contents, type, name) => ({ contents, type, name }),
  },
  LockService: { getScriptLock: () => ({ tryLock: () => !busy, releaseLock: () => { unlocked++; } }) },
  CacheService: { getScriptCache: () => ({ get: key => cache.get(key), put: (key, value, expiry) => { assert.equal(expiry, 21600); cache.set(key, value); } }) },
  MailApp: { getRemainingDailyQuota: () => quota, sendEmail: message => { if (mailFailure || (confirmationFailure && message.to !== 'goodworksbyswiftworks@gmail.com')) throw new Error('Mail service timeout.'); messages.push(message); quota--; } },
  ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: text => ({ setMimeType: type => { assert.equal(type, 'application/json'); return JSON.parse(text); } }) },
});
vm.runInContext(source, context);
const data = () => ({ name: 'Studio test', email: 'reply@example.com', brief: 'A shop website.\nNo HTML interpretation.', reference: randomUUID(), timestamp: Math.floor(Date.now() / 1000) });
const signed = (payload, key = secret) => { const text = JSON.stringify(payload); return { payload: text, signature: createHmac('sha256', key).update('relay:' + text).digest('hex') }; };
const post = envelope => context.doPost({ postData: { contents: JSON.stringify(envelope) } });
assert.equal(context.doGet().service, 'SwiftWorks enquiry relay');
assert.equal(JSON.stringify(context.doGet()).includes(secret), false);
let payload = data();
assert.equal(post(signed(payload)).success, true);
assert.equal(messages.length, 2);
assert.equal(messages[0].to, 'goodworksbyswiftworks@gmail.com');
assert.equal(messages[0].replyTo, payload.email);
assert.ok(messages[0].body.includes(payload.brief));
assert.ok(messages[0].body.includes(payload.reference));
assert.equal(messages[1].to, payload.email);
assert.equal(messages[1].replyTo, 'goodworksbyswiftworks@gmail.com');
assert.equal(messages[1].subject, 'We received your enquiry | SwiftWorks');
assert.ok(messages[1].body.includes(payload.reference));
assert.ok(!messages[1].body.includes(payload.brief));
assert.ok(!messages[1].body.includes(payload.name));
assert.ok(messages[1].htmlBody.includes(payload.reference));
assert.ok(!messages[1].htmlBody.includes(payload.brief));
assert.ok(!messages[1].htmlBody.includes(payload.name));
assert.ok(!/<(?:img|script|iframe)\b|https?:\/\/(?!swiftworks\.pages\.dev\/)/i.test(messages[1].htmlBody), 'confirmation must not load trackers, fonts or remote artwork');
assert.equal(post(signed(payload)).confirmation, 'sent');
assert.equal(post(signed(payload)).success, true);
assert.equal(messages.length, 2, 'signed retry must not resend either email');
assert.equal(post({ ...signed(data()), signature: '0'.repeat(64) }).success, false);
assert.equal(post(signed(data(), 'wrong-key')).success, false);
const tampered = signed(data()); tampered.payload += ' ';
assert.equal(post(tampered).success, false);
for (const changes of [
  { timestamp: Math.floor(Date.now() / 1000) - 301 },
  { timestamp: Math.floor(Date.now() / 1000) + 301 },
  { name: '' }, { name: 'x'.repeat(101) }, { name: 'Name\nBcc:other@example.com' },
  { email: 'x\r\nBcc:attacker@example.com' }, { brief: '' }, { brief: 'x'.repeat(5001) },
  { reference: 'not-a-uuid' },
]) assert.equal(post(signed({ ...data(), ...changes })).success, false);
assert.equal(post({ payload: 'x'.repeat(24001), signature: '0'.repeat(64) }).success, false);
quota = 0;
assert.equal(post(signed(data())).uncertain, false);
quota = 100; busy = true;
assert.equal(post(signed(data())).success, false);
busy = false; mailFailure = true;
assert.equal(post(signed(data())).uncertain, true, 'a mail service exception must not invite an automatic retry');
mailFailure = false;
assert.ok(unlocked > 2, 'locks must be released after failures');
quota = 1; payload = data();
const beforeLowQuota = messages.length;
assert.equal(post(signed(payload)).confirmation, 'failed');
assert.equal(post(signed(payload)).success, true, 'confirmation quota must not reject a delivered enquiry');
assert.equal(messages.length, beforeLowQuota + 1, 'prioritize the studio copy and do not resend it');
quota = 100; confirmationFailure = true; payload = data();
const beforeConfirmationFailure = messages.length;
assert.equal(post(signed(payload)).confirmation, 'uncertain');
confirmationFailure = false;
assert.equal(post(signed(payload)).success, true);
assert.equal(messages.length, beforeConfirmationFailure + 1, 'uncertain confirmation must not resend either message');
payload = data(); cache.set(payload.reference, 'sent');
assert.equal(post(signed(payload)).confirmation, 'not_requested', 'legacy receipts must not generate new mail');
context.configureRelay();
assert.equal(properties.get('DELIVERY_SECRET'), secret, 'repeat setup must preserve the connection key');
const connection = messages.at(-1);
assert.equal(connection.to, 'goodworksbyswiftworks@gmail.com');
assert.equal(connection.attachments[0].name, 'swiftworks-relay-connection.json');
assert.equal(JSON.parse(connection.attachments[0].contents).DELIVERY_SECRET, secret);
assert.ok(!connection.body.includes(secret));
properties.delete('DELIVERY_SECRET');
assert.equal(post(signed(data())).success, false);
console.log('PASS: relay signatures, expiry, validated recipients, private HTML/plain-text confirmations, deduplication, partial failures, quota and private setup.');
