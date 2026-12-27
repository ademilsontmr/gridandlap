import { defineConfig } from 'astro/config';
import { SITE } from './src/lib/site.mjs';
export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
