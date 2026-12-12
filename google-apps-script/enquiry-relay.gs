// Deploy as the SwiftWorks account, execute as yourself, access: Anyone.
// Run configureRelay once after authorizing MailApp. The connection key is
// stored in Script Properties and delivered as a private JSON attachment.
const STUDIO_EMAIL = 'goodworksbyswiftworks@gmail.com';

function configureRelay() {
  const properties = PropertiesService.getScriptProperties();
  let secret = properties.getProperty('DELIVERY_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid();
    properties.setProperty('DELIVERY_SECRET', secret);
  }
  MailApp.sendEmail({
    to: STUDIO_EMAIL,
    subject: 'SwiftWorks enquiry relay connection',
    body: 'The SwiftWorks enquiry relay is ready. The attached connection file contains a private key for the website backend. Keep it private; do not add it to the public repository.',
    attachments: [Utilities.newBlob(JSON.stringify({ DELIVERY_SECRET: secret }), 'application/json', 'swiftworks-relay-connection.json')],
  });
}

function doGet() {
  return relayJson({ service: 'SwiftWorks enquiry relay' });
}

function doPost(event) {
  const secret = PropertiesService.getScriptProperties().getProperty('DELIVERY_SECRET');
  if (!secret) return relayJson({ success: false, message: 'Delivery is not configured.' });
  let attempted = false;
  try {
    const raw = event && event.postData && event.postData.contents;
    if (!raw || raw.length > 30000) throw new Error('Invalid request.');
    const envelope = JSON.parse(raw);
    if (typeof envelope.payload !== 'string' || envelope.payload.length > 24000 || !/^[0-9a-f]{64}$/.test(envelope.signature || '')) throw new Error('Invalid request.');
    const expected = Utilities.computeHmacSha256Signature('relay:' + envelope.payload, secret, Utilities.Charset.UTF_8)
      .map(value => ('0' + ((value + 256) % 256).toString(16)).slice(-2)).join('');
    let difference = 0;
    for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ envelope.signature.charCodeAt(i);
    if (difference !== 0) throw new Error('Invalid signature.');
    const data = JSON.parse(envelope.payload);
    if (!Number.isInteger(data.timestamp) || Math.abs(Date.now() / 1000 - data.timestamp) > 300) throw new Error('Request expired.');
    if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 100 || /[\x00-\x1f\x7f]/.test(data.name)) throw new Error('Invalid name.');
    if (typeof data.email !== 'string' || data.email.length > 254 || !/^[^\s@<>()\[\]\\,;:"]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(data.email)) throw new Error('Invalid email.');
    if (typeof data.brief !== 'string' || !data.brief.trim() || data.brief.length > 5000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(data.brief)) throw new Error('Invalid brief.');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.reference || '')) throw new Error('Invalid reference.');
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) throw new Error('Delivery is busy. Please try again.');
    try {
      const cache = CacheService.getScriptCache();
      if (cache.get(data.reference)) return relayJson({ success: true });
      if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Email delivery quota reached.');
      attempted = true;
      MailApp.sendEmail({
        to: STUDIO_EMAIL,
        replyTo: data.email,
        subject: 'SwiftWorks project enquiry',
        name: 'SwiftWorks enquiries',
        body: 'Name: ' + data.name + '\nEmail: ' + data.email + '\n\nTell us about your project:\n' + data.brief + '\n\nReference: ' + data.reference,
      });
      cache.put(data.reference, 'sent', 21600);
      return relayJson({ success: true });
    } finally { lock.releaseLock(); }
  } catch (error) {
    return relayJson({ success: false, uncertain: attempted, message: String(error.message || 'Delivery failed.').slice(0, 200) });
  }
}

function relayJson(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
