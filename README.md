<div align="center">

# resume-as-code

**Your CV as code.** One YAML file generates a personal website and ATS-friendly PDF CVs.<br>
Your real data stays private, the template stays public.

[![Build and deploy](https://github.com/tes23/resume-as-code/actions/workflows/pages.yml/badge.svg)](https://github.com/tes23/resume-as-code/actions/workflows/pages.yml)
[![Astro](https://img.shields.io/badge/Astro-v6-BC52EE?logo=astro&logoColor=white)](https://astro.build)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[**Live example**](https://tes23.github.io/resume-as-code/) · [Report a bug](https://github.com/tes23/resume-as-code/issues) · [Request a feature](https://github.com/tes23/resume-as-code/issues)

</div>

<p align="center">
  <img src="docs/preview.png" alt="The example website" width="62%">
  <img src="docs/cv-preview.png" alt="A page of the example PDF CV" width="30%">
</p>

The example shows Elena Everhart, a fictional person. Every name, company and link in it is made up, and the portrait is AI-generated.

## What you get

- **One source of truth:** `cv.yaml` holds your profile, experience, skills, education and the website-only content.
- **A personal website:** Astro, React and Tailwind CSS, light and dark mode, an optional MDX blog, Open Graph tags and a sitemap.
- **PDF CVs:** one per profile, with a photo, without one, or both. Real, selectable text in a single column, so applicant tracking systems can read it. Each profile can reorder, shorten and hide content, and the build warns when a CV is longer than its page limit.
- **A master CV** in Markdown with everything in one place.
- **Private by design:** your data lives in `cv/private/`, which git ignores. The public repository only has the fictional example. The website gets only what it shows, so your phone number stays in the PDFs.
- **A leak check:** a git hook blocks commits that contain words from your private list, such as your name or employers.
- **An encrypted backup:** optional [age](https://age-encryption.org) snapshots of `cv/private/` that you can keep in a private repository.
- **GitHub Pages:** a workflow tests and builds every pull request and deploys `main`.

## How it works

```
cv/private/cv.yaml  ─┐                      ┌─► src/data/cv.generated.json ─► website (dist/)
  (or cv/example/)   ├─► pnpm cv ───────────┼─► cv/dist/master-cv.md
cv/private/profiles ─┘                      └─► cv/dist/*.pdf
```

The build reads the first folder that has a `cv.yaml`: `$CV_DIR`, then `cv/private/`, then `cv/example/`. A fresh clone and the GitHub Pages build therefore show the example, and your own machine shows your data.

## Quick start

**Prerequisites:** Node.js 22.12 or newer (`pnpm test` needs 22.18 or newer) and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/tes23/resume-as-code
cd resume-as-code
pnpm install
pnpm dev                                   # the example site at http://localhost:4321
```

Make it yours:

```bash
cp -r cv/example cv/private                # cv/private/ is gitignored
# edit cv/private/cv.yaml, the profiles and the images in cv/private/public/
pnpm exec playwright install --with-deps chromium   # once, for the PDFs
pnpm cv                                    # website data, master CV and PDFs in cv/dist/
pnpm dev
```

Then protect your repository from leaks:

```bash
# one word per line: your name, employers, e-mail, phone number, customer names
$EDITOR cv/private/check-leaks.txt
pnpm hooks:install
```

The full guide to `cv.yaml`, profiles, [photos](cv/README.md#photos), the leak check and the encrypted backup is in [cv/README.md](cv/README.md).

## Customising

| What | Where |
| --- | --- |
| Profile, experience, skills, education, projects, photos, links | `cv/private/cv.yaml` (see `cv/example/cv.yaml`) |
| CV variants: order, wording, hidden roles, page limit | `cv/private/profiles/*.yaml` |
| Website and PDF images | `cv/private/public/` and `cv/private/assets/` |
| Theme colours, font size, posts per page, SEO | `src/data/config.ts` |
| Blog posts (shown when `website.blog: true`) | `src/content/blog/*.mdx` |
| Section headings and skill icons | `src/data/resume.tsx` |

**Theme colours:** pick a theme at [ui.shadcn.com/themes](https://ui.shadcn.com/themes) or [tweakcn.com](https://tweakcn.com) and paste its variables into the `light` and `dark` blocks of `config.ts`, without the `--` prefix and in camelCase (`card-foreground` becomes `cardForeground`).

**Fonts:** install a variable font from [fontsource.org](https://fontsource.org) with `pnpm add @fontsource-variable/<name>`, then change the `@import` and `--font-sans` in `src/styles/global.css`. You need a sans and a mono font, for example `inter` with `jetbrains-mono`. The PDFs use the bundled Inter font in `cv/assets/fonts/`.

**Blog posts** need this front matter:

```mdx
---
title: "Your post title"
publishedAt: "2025-01-01"
summary: "One line shown in the post list."
image: "https://..."   # optional cover image
updatedAt: "2025-02-01" # optional
author: "Your name"     # optional
---
```

## Commands

| Command | Action |
| --- | --- |
| `pnpm dev` | Generate the website data and start the dev server |
| `pnpm build` | Generate the website data and build the site into `dist/` |
| `pnpm preview` | Serve the built site |
| `pnpm cv` | Build the website data, the master CV and every PDF |
| `pnpm cv --site` | Website data and master CV only, no browser needed |
| `pnpm cv --cv` | Master CV and PDFs only, the website data is left alone |
| `pnpm cv --only <profile>` | The PDFs of one profile (add `--cv` to skip the website data) |
| `pnpm avatar <photo>` | Make the hair pop-out photo for the website and the PDFs from one photo (needs Python 3.9+) |
| `pnpm test` | Run the unit tests |
| `pnpm check:dist` | Check the internal links in `dist/` |
| `pnpm check:leaks` | Check the working tree for private words |
| `pnpm check:leaks:history` | Check every commit on branches, tags and remote branches |
| `pnpm hooks:install` | Install the leak check git hooks |
| `pnpm cv:backup` | Encrypt `cv/private/` into `cv/vault/` with age |
| `pnpm cv:restore --identity <key>` | Decrypt the backup into an empty `cv/private/` |

## Deployment

The site is fully static. `pnpm build` writes it to `dist/`, which any static host can serve.

**The example on GitHub Pages:** in the repository settings, set Pages > Source to **GitHub Actions**. The workflow in `.github/workflows/pages.yml` deploys `main` to `https://<owner>.github.io/<repo>/`. GitHub Actions never sees `cv/private/`, so this always shows the example. For a custom domain, set the repository variables `SITE_URL` and `SITE_BASE`.

**Your own site:** build it on your machine, where `cv/private/` exists, and upload `dist/` to your host. The canonical URL comes from `person.site_url` in `cv.yaml`. Override it with `SITE_URL`, and set `SITE_BASE` when the site is served from a sub-path.

```bash
pnpm build                                  # uses cv/private/
SITE_URL=https://example.com pnpm build     # other URL
CV_DIR=cv/example pnpm dev                  # preview the example while cv/private/ exists
```

**On your own server with rsync:** the site is plain files, so copying `dist/` is the whole deployment.

```bash
rsync -avz --delete --dry-run dist/ user@server.example.com:/var/www/site/   # only lists what would change
rsync -avz --delete dist/ user@server.example.com:/var/www/site/
```

`--delete` removes everything in the target folder that is not in `dist/`, so read the dry run first. Keep the trailing slash after `dist/`. If your domain sits behind a proxy such as Cloudflare, connect to the server's own host name or IP address. Write the real target in `cv/private/`, not in a tracked file.

In components, wrap internal paths in `url()` from `src/lib/url.ts` so they work under any base path.

## Project structure

```
cv/
├── example/              fictional example data (Elena Everhart)
├── private/              your data, gitignored
├── vault/                optional encrypted backup, its own repository
├── assets/fonts/         Inter for the PDFs (SIL Open Font License)
└── README.md             the CV guide
scripts/
├── build-cv.cjs          cv.yaml to website data, master CV and PDFs
├── hairpop/              the hair pop-out profile photo (pnpm avatar)
├── cv-vault.cjs          encrypted backup and restore
├── check-leaks.sh        private word check
├── install-hooks.sh      git hooks for the leak check
└── check-dist.mjs        link check for the built site
src/
├── data/                 resume.tsx (maps the generated data), config.ts, cv-types.ts
├── components/           UI components
├── content/blog/         MDX blog posts
├── layouts/              page layout and meta tags
├── styles/               global.css: Tailwind and fonts
├── lib/                  url(), pagination and blog helpers
└── pages/                home page, blog list and posts
tests/                    unit tests (node --test)
docs/                     README images
```

## Credits

- Based on [Starfolio](https://github.com/webrating/starfolio) (MIT), an Astro portfolio template, which is inspired by [dillionverma/portfolio](https://github.com/dillionverma/portfolio).
- [Astro](https://astro.build), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com), [Playwright](https://playwright.dev) and [age](https://age-encryption.org).
- [Inter](https://rsms.me/inter/) by Rasmus Andersson, SIL Open Font License 1.1.

## License

[MIT](LICENSE). The bundled Inter font is under the [SIL Open Font License](cv/assets/fonts/OFL.txt).
