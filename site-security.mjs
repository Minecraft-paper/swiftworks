import { createHash } from 'node:crypto';

export function securityHeaders(html = '') {
  const hash = text => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\bsrc\s*=/i.test(match[1])).map(match => hash(match[2]));
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map(match => hash(match[1]));
  return {
    'Content-Security-Policy': [
      "default-src 'none'", `script-src 'self' ${scripts.join(' ')}`.trim(),
      "script-src-attr 'none'", `style-src 'self' ${styles.join(' ')}`.trim(),
      // GSAP updates element styles; arbitrary inline scripts remain blocked.
      "style-src-attr 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'",
      "connect-src 'self'", "object-src 'none'", "base-uri 'none'",
      "frame-src 'none'", "frame-ancestors 'none'", "form-action 'none'",
    ].join('; '),
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
}
