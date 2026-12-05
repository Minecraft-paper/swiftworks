import { readFile } from 'node:fs/promises';
import path from 'node:path';

const template = new URL('./index.template.html', import.meta.url);
const themeInit = new URL('../../src/theme-init.js', import.meta.url);

export async function renderStrokesPreview(siteRoot) {
  const [source, theme, home] = await Promise.all([
    readFile(template, 'utf8'),
    readFile(themeInit, 'utf8'),
    readFile(path.join(siteRoot, 'index.html'), 'utf8'),
  ]);

  // Share the site build's form, footer, and theme switch with the preview.
  function fragment(pattern) {
    const match = home.match(pattern);
    if (!match) throw new Error(`Missing site markup for Strokes C: ${pattern}`);
    return match[0]
      .replaceAll('index.html#', '#')
      .replaceAll('assets/', '/assets/')
      .replace(/href="([\w-]+\.html)"/g, 'href="/$1"');
  }

  const parts = {
    head: `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><script>${theme}</script><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/styles.css"><script type="module" src="/main.js"></script>`,
    toggle: fragment(/<button class="scheme-toggle"[\s\S]*?<\/button>/),
    enquiry: fragment(/<section class="enquiry"[\s\S]*?<\/section>/),
    footer: fragment(/<footer[\s\S]*?<\/footer>/)
      .replace(/<div class="voyage"><picture>[\s\S]*?<\/picture>/, '<div class="voyage voyage--artwork" id="footer-artwork"><img src="./ship-favorite.webp" width="2200" height="1272" alt="The sailing ship Favorite under full sail off Greenock, with two tall ships nearby." loading="lazy" decoding="async">')
      .replace('<div class="shell colophon-content">', '<div class="shell colophon-content"><p class="footer-art-credit"><a href="https://www.nga.gov/artworks/60817-ship-favorite-maneuvering-greenock">Robert Salmon, <cite>The Ship “Favorite” Maneuvering Off Greenock</cite>, 1819</a></p>'),
  };

  return source.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!Object.hasOwn(parts, name)) throw new Error(`Unknown Strokes C placeholder: ${name}`);
    return parts[name];
  });
}
