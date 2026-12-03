// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkGfm from 'remark-gfm';
import rehypePrettyCode from 'rehype-pretty-code';
import { remarkCodeMeta } from './src/lib/remark-code-meta.ts';
import { readFileSync } from 'node:fs';
import { CONFIG } from './src/data/config.ts';

// Written by `pnpm cv --site`, which runs before `pnpm dev` and `pnpm build`.
/** @type {{ person?: { siteUrl?: string }, website?: { blog?: boolean } }} */
let cv = {};
try {
  cv = JSON.parse(readFileSync(new URL('./src/data/cv.generated.json', import.meta.url), 'utf8'));
} catch {
  // Not generated yet, for example when running `astro` directly. The defaults below apply.
}
const BLOG = cv.website?.blog === true;

/** @type {import('rehype-pretty-code').Options} */
const prettyCodeOptions = {
  theme: {
    light: 'github-light',
    dark: 'github-dark',
  },
  keepBackground: false,
};

// Where the site is served. GitHub Actions sets both for GitHub Pages
// (for example https://<user>.github.io and /<repo>). Locally the defaults
// are person.site_url from cv.yaml (or the URL in src/data/config.ts) and the root path.
const SITE_URL = process.env.SITE_URL || cv.person?.siteUrl || CONFIG.site.url;
const SITE_BASE = process.env.SITE_BASE || '/';

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  output: 'static',

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [
    react(),
    mdx({
      remarkPlugins: [remarkGfm, remarkCodeMeta],
      rehypePlugins: [[rehypePrettyCode, prettyCodeOptions]],
      syntaxHighlight: false,
    }),
    sitemap({ filter: (page) => BLOG || !new URL(page).pathname.includes('/blog') }),
  ],

  markdown: {
    syntaxHighlight: false,
    remarkPlugins: [remarkGfm, remarkCodeMeta],
    rehypePlugins: [[rehypePrettyCode, prettyCodeOptions]],
  },
});
