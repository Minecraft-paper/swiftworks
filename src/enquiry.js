const singleLine = /[\u0000-\u001F\u007F]/u;
const unsafeBrief = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;
const loneSurrogate = /[\uD800-\uDFFF]/u;

export function validateProjectBrief(data) {
  const name = String(data.name ?? '').trim();
  const email = String(data.email ?? '').trim();
  const brief = String(data.brief ?? '').trim();
  const errors = {};
  if (!name || name.length > 100 || singleLine.test(name) || loneSurrogate.test(name)) {
    errors.name = 'Enter your name on one line, using no more than 100 characters.';
  }
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email) ||
      singleLine.test(email) || loneSurrogate.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!brief || brief.length > 5000 || unsafeBrief.test(brief) || loneSurrogate.test(brief)) {
    errors.brief = 'Describe your project using no more than 5,000 characters.';
  }
  return errors;
}

export function buildProjectDraft(data) {
  if (Object.keys(validateProjectBrief(data)).length) throw new TypeError('Invalid project brief.');
  const body = `Name: ${data.name.trim()}\nEmail: ${data.email.trim()}\n\nProject brief:\n${data.brief.trim()}`;
  return 'mailto:cewpty@gmail.com?cc=ronaldoswy7%40gmail.com&subject=' +
    encodeURIComponent('SwiftWorks project brief') + '&body=' + encodeURIComponent(body);
}
