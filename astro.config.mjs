import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://bitressium.com',
  // Builds /start.html rather than /start/index.html, so Cloudflare serves /start without a redirect.
  build: { format: 'file' },
  trailingSlash: 'never',
  integrations: [react(), sitemap({ filter: (page) => !page.endsWith('/start/sent') })],
});
