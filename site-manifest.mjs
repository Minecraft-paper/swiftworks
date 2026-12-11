// Deployment is an explicit list, so local files cannot become public by accident.
export const sourceFiles = [
  'main.js', 'enquiry.js', 'enquiry-form.js', 'motion.js', 'ascii-background.js', 'gate-recipe.js', 'footer-art.js',
  'assets/sea-800.webp', 'assets/sea-1600.webp', 'assets/voyage-800.webp',
  'assets/voyage-1600.webp', 'assets/silk.webp', 'assets/cartoon-800.webp', 'assets/cartoon-1600.webp',
  'assets/stage-1.webp', 'assets/stage-2.webp', 'assets/stage-3.webp',
  'fonts/instrument-serif.woff2', 'fonts/instrument-serif-OFL.txt',
  'fonts/manrope.woff2', 'fonts/manrope-OFL.txt',
  'vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js', 'vendor/lenis.mjs',
  'vendor/lenis.css', 'vendor/GSAP-LICENSE.txt', 'vendor/LENIS-LICENSE.txt',
];
export const publicFiles = [
  ...sourceFiles, 'index.html', '404.html', 'privacy.html', 'cookies.html',
  'terms.html', 'project-policy.html', 'refunds.html', 'accessibility.html',
  'security.html', 'policies.html', 'credits.html', 'styles.css', 'share.jpg',
  'favicon.svg', 'robots.txt', 'sitemap.xml', '.well-known/security.txt',
].sort();

export function assertPublicFiles(files) {
  if (!Array.isArray(files) || files.length !== publicFiles.length ||
      files.some(file => typeof file !== 'string') ||
      [...files].sort().some((file, index) => file !== publicFiles[index])) {
    throw new Error('Public manifest differs from the reviewed site-manifest.mjs allowlist.');
  }
}
