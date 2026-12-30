import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Static output — pages (incl. blog posts) are pre-rendered at build for SEO.
// Store/blog data is fetched at build via the Wix SDK; new posts appear on
// the next deploy (trigger a Cloudflare deploy hook from the blog pipeline).
export default defineConfig({
  site: 'https://www.chrisstirling.com',
  // The per-video Chapter One addresses are copies of /chapter-one, so they stay out of the sitemap.
  integrations: [sitemap({ filter: (page) => !/\/chapter-one\/.+/.test(page) })],
});
