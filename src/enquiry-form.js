import { validateProjectBrief } from './enquiry.js';

export function initEnquiryForm(form) {
  form.noValidate = true;
  const fields = ['name', 'email', 'brief'].map(name => form.elements.namedItem(name));
  const status = form.querySelector('[role="status"]'), button = form.querySelector('[type="submit"]');
  const widget = form.querySelector('[data-turnstile]');
  let widgetId, dirty = false, sending = false, requestId = crypto.randomUUID(), lastPayload = '';
  button.disabled = false;
  const clear = field => { field.removeAttribute('aria-invalid'); document.getElementById(field.id + '-error').textContent = ''; };
  for (const field of fields) field.addEventListener('input', () => { dirty = fields.some(input => input.value.trim()); clear(field); status.textContent = ''; });
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.onload = () => {
    widgetId = window.turnstile.render(widget, {
      sitekey: widget.dataset.sitekey, action: 'project_enquiry', theme: 'auto', size: 'flexible',
      'error-callback': () => { status.textContent = 'Spam protection could not load. Try again or email us directly.'; },
    });
  };
  script.onerror = () => { status.textContent = 'Spam protection could not load. Check your connection or email us directly.'; };
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); document.head.append(script); }
  }, { rootMargin: '500px' });
  observer.observe(form);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const data = Object.fromEntries(fields.map(field => [field.name, field.value.trim()]));
    const errors = validateProjectBrief(data);
    let first;
    for (const field of fields) {
      clear(field);
      const error = errors[field.name] || (!field.checkValidity() ? 'Enter a valid email address.' : '');
      if (error) { field.setAttribute('aria-invalid', 'true'); document.getElementById(field.id + '-error').textContent = error; first ??= field; }
    }
    if (first) { first.focus(); return; }
    const token = widgetId === undefined ? '' : window.turnstile.getResponse(widgetId);
    if (!token) { status.textContent = 'Complete the spam-protection check before sending.'; widget.focus(); return; }
    const payload = JSON.stringify(data);
    if (lastPayload && payload !== lastPayload) requestId = crypto.randomUUID();
    lastPayload = payload;
    sending = true; button.disabled = true; button.textContent = 'Sending…'; form.setAttribute('aria-busy', 'true');
    status.textContent = 'Sending your enquiry…';
    try {
      const response = await fetch('/api/enquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, requestId, token, website: form.elements.namedItem('website').value }),
        signal: AbortSignal.timeout(35000),
      });
      let result;
      try { result = await response.json(); } catch { throw new Error('The enquiry service could not be reached. Your entries are still here; please try again or email us.'); }
      if (!response.ok || result.ok !== true) {
        for (const field of fields) if (result.errors?.[field.name]) { field.setAttribute('aria-invalid', 'true'); document.getElementById(field.id + '-error').textContent = result.errors[field.name]; first ??= field; }
        first?.focus();
        throw new Error(result.message || 'The enquiry could not be sent. Please try again or email us.');
      }
      form.reset(); dirty = false; lastPayload = ''; requestId = crypto.randomUUID();
      status.textContent = result.message;
    } catch (error) {
      status.textContent = error.name === 'TimeoutError' || error.name === 'TypeError'
        ? 'We couldn’t confirm delivery. Your entries are still here. Please try again or email the studio.' : error.message;
    } finally {
      sending = false; button.disabled = false; button.innerHTML = 'Send enquiry <span aria-hidden="true">↗</span>'; form.removeAttribute('aria-busy');
      if (widgetId !== undefined) window.turnstile.reset(widgetId);
    }
  });
  addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
}
