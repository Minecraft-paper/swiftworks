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
      const receipt = cache.get(data.reference);
      if (receipt) return relayJson(receipt === 'sent' ? { success: true, confirmation: 'not_requested' } : JSON.parse(receipt));
      if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Email delivery quota reached.');
      attempted = true;
      MailApp.sendEmail({
        to: STUDIO_EMAIL,
        replyTo: data.email,
        subject: 'SwiftWorks project enquiry',
        name: 'SwiftWorks enquiries',
        body: 'Name: ' + data.name + '\nEmail: ' + data.email + '\n\nTell us about your project:\n' + data.brief + '\n\nReference: ' + data.reference,
      });
      const result = { success: true, confirmation: 'uncertain' };
      cache.put(data.reference, JSON.stringify(result), 21600);
      try {
        if (MailApp.getRemainingDailyQuota() < 1) result.confirmation = 'failed';
        else {
          MailApp.sendEmail({
            to: data.email,
            replyTo: STUDIO_EMAIL,
            subject: 'We received your enquiry | SwiftWorks',
            name: 'SwiftWorks',
            htmlBody: confirmationHtml(data.reference),
            body: 'Hello,\n\nThanks for getting in touch with SwiftWorks. We have received your project enquiry and will review it. We will reply to this email address to discuss the next steps.\n\nIf you would like to add anything, just reply to this email.\n\nYour enquiry reference: ' + data.reference + '\n\nSwiftWorks\nhttps://swiftworks.pages.dev/\n\nThis confirmation was sent because this email address was used to submit an enquiry on our website. If that was not you, you can ignore it.',
          });
          result.confirmation = 'sent';
        }
      } catch { /* The studio copy is delivered; never resend it for a confirmation failure. */ }
      cache.put(data.reference, JSON.stringify(result), 21600);
      return relayJson(result);
    } finally { lock.releaseLock(); }
  } catch (error) {
    return relayJson({ success: false, uncertain: attempted, message: String(error.message || 'Delivery failed.').slice(0, 200) });
  }
}

function confirmationHtml(reference) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>We received your enquiry | SwiftWorks</title></head>
<body style="margin:0;padding:0;background-color:#F7F1E8;color:#452B3E;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">Thanks for getting in touch. Your project enquiry is with SwiftWorks.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F7F1E8" style="background-color:#F7F1E8;"><tr><td align="center" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
<tr><td bgcolor="#452B3E" style="padding:28px 24px;background-color:#452B3E;color:#FFF5E5;font-family:Georgia,'Times New Roman',serif;font-size:40px;line-height:44px;letter-spacing:-1.5px;">SwiftWorks.</td></tr>
<tr><td bgcolor="#FFF5E5" style="padding:32px 24px;background-color:#FFF5E5;color:#452B3E;font-family:Arial,Helvetica,sans-serif;">
<h1 style="margin:0 0 24px;font-family:Georgia,'Times New Roman',serif;font-size:36px;line-height:40px;font-weight:400;color:#452B3E;">Your enquiry<br>is with us.</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:26px;">Thanks for getting in touch with SwiftWorks. We’ve received your project enquiry and will review it. We’ll reply to this email address to discuss the next steps.</p>
<p style="margin:0 0 28px;font-size:16px;line-height:26px;">Have something to add? Just reply to this email.</p>
<p style="margin:0 0 6px;font-size:14px;line-height:22px;color:#92512F;">Your enquiry reference</p>
<p style="margin:0;font-size:14px;line-height:22px;word-break:break-all;overflow-wrap:anywhere;color:#452B3E;">${reference}</p>
</td></tr>
<tr><td bgcolor="#92512F" style="padding:12px 24px 20px;background-color:#92512F;color:#FFF5E5;font-family:Arial,Helvetica,sans-serif;">
<a href="https://swiftworks.pages.dev/" style="display:inline-block;padding:12px 0;color:#FFF5E5;font-size:16px;line-height:22px;text-decoration:underline;">Visit SwiftWorks</a>
<p style="margin:0;font-size:13px;line-height:20px;">Independent minds. Original websites.</p>
</td></tr>
<tr><td style="padding:20px 12px 0;color:#452B3E;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:19px;">This confirmation was sent because this email address was used to submit an enquiry on our website. If that wasn’t you, you can ignore it.</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}

function relayJson(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
