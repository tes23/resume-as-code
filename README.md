<div align="center">

<img src="docs/hero.jpg" alt="A personal website, a PDF CV and a mobile view, all generated from one YAML file, with a portrait whose hair pops out of the circle" width="100%">

# Resume As Code

### Write your CV once. Get a website, PDFs and a portrait.

One YAML file becomes a personal website, ATS-friendly PDF CVs and a profile photo<br>where your hair pops out of the circle. Your real data stays private, the template stays public.

[![Build and deploy](https://github.com/tes23/resume-as-code/actions/workflows/pages.yml/badge.svg)](https://github.com/tes23/resume-as-code/actions/workflows/pages.yml)
[![Astro](https://img.shields.io/badge/Astro-v6-BC52EE?logo=astro&logoColor=white)](https://astro.build)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[**Live example**](https://tes23.github.io/resume-as-code/) · [Report a bug](https://github.com/tes23/resume-as-code/issues) · [Request a feature](https://github.com/tes23/resume-as-code/issues)

</div>

The example shows Elena Everhart, a fictional person. Every name, company and link in it is made up, and the portrait is AI-generated.

## What you get

<table>
  <tr>
    <td valign="top" width="33%">
      <br>
      <b>📝 One source of truth</b>
      <br>
      <code>cv.yaml</code> holds your profile, experience, skills and education. Change it once, everything updates.
      <br><br>
    </td>
    <td valign="top" width="33%">
      <br>
      <b>🌐 A personal website</b>
      <br>
      Key numbers, a logo strip, engagement cards, an experience list that opens on click and a contact block. Light and dark, mobile ready, free hosting on GitHub Pages.
      <br><br>
    </td>
    <td valign="top" width="33%">
      <br>
      <b>📄 PDF CVs that pass the robots</b>
      <br>
      Real, selectable text in one column, so applicant tracking systems can read it. With or without photo, one per profile.
      <br>
    </td>
  </tr>
  <tr>
    <td valign="top" width="33%">
      <br>
      <b>🧑‍🎤 A portrait that stands out</b>
      <br><br>
      <a href="#meet-hairpop-a-portrait-that-stands-out">hairpop</a> turns any photo into a circle avatar where the hair breaks out of the frame.
      <br><br>
    </td>
    <td valign="top" width="33%">
      <br>
      <b>🎯 Variants for every job</b>
      <br><br>
      Reorder, shorten and hide content per profile, for example Engineering Manager and Delivery Lead. The build warns when a CV is too long.
      <br><br>
    </td>
    <td valign="top" width="33%">
      <br>
      <b>🔒 Private by design</b>
      <br><br>
      Your data lives in <code>cv/private/</code>, which git ignores. A git hook blocks commits that contain your name, employers or phone number. The e-mail address on the website is encoded and put together only on click, so spam robots cannot harvest it.
      <br><br>
    </td>
  </tr>
</table>

Also included: a **master CV** in Markdown with everything in one place, an optional **encrypted backup** of your private data ([age](https://age-encryption.org)), and a **GitHub Pages workflow** that tests every pull request and deploys `main`.

## How it works

<p align="center">
  <img src="docs/how-it-works.jpg" alt="cv.yaml is turned by pnpm cv into a website, PDF CVs, a master CV and a portrait" width="100%">
</p>

The build reads the first folder that has a `cv.yaml`: `$CV_DIR`, then `cv/private/`, then `cv/example/`. A fresh clone and the GitHub Pages build therefore show the example, and your own machine shows your data.

## Meet hairpop: a portrait that stands out

Most CV photos are a plain circle that chops off the top of your head. **hairpop** keeps the photo in the circle and lets your hair rise out of it. Give it one ordinary photo, get the two files you need: a transparent WebP for the website and a transparent PNG for the PDFs.

<p align="center">
  <img src="docs/hairpop-steps.jpg" alt="Elena's photo, the cut-out, the circle with the hair pop-out, and the result on the website and in the PDF" width="100%">
</p>

Try it with your own photo:

```bash
cp ~/Pictures/me.jpg cv/private/assets/photo-source.jpg
pnpm avatar                    # writes public/avatar.webp and assets/photo-cutout.png
pnpm cv                        # rebuild the website data and the PDFs
```

<p align="center">
  <img src="docs/hairpop-options.jpg" alt="The same photo with default, mirrored, no ring, closer and bold ring settings" width="100%">
</p>

<p align="center">
  <img src="docs/hairpop-where.jpg" alt="The portrait in the website header in light and dark mode, and in the header of a PDF CV" width="100%">
</p>

- **Private:** the cut-out runs on your computer. Your photo is never uploaded.
- **Sharp:** AI segmentation (IS-Net) plus alpha matting keeps the fine strands of hair and drops the background between them.
- **Tunable:** zoom, crop, ring, mirroring and more are flags. Not happy? Run it again with other values.
- **Needs:** Python 3.9+. The first run sets up its own virtual environment and downloads the model (about 180 MB) once. Nothing is installed globally.

The Elena example was made with `CV_DIR=cv/example pnpm avatar --force-example --mirror-pdf --zoom 1.23 --crop-top=-0.015`. All options and a step-by-step example are in [scripts/hairpop/README.md](scripts/hairpop/README.md).

## The website

<p align="center">
  <img src="docs/website.jpg" alt="The example home page with the hero, the key numbers and the About section, next to the Experience section with one role opened" width="100%">
</p>

The home page is built from `cv.yaml`, one section at a time. `website.sections` picks and orders the sections, the same way `sections` in a profile does for a PDF. A section without data is hidden.

| Section | What it shows | Where it comes from |
| --- | --- | --- |
| Hero | Name, a line or two of text, an availability badge, "Get in touch" and LinkedIn buttons | `person` |
| Highlights | A strip of big numbers | `highlights` |
| About | The summary, the first paragraph larger | `summary` (a paragraph with `site: false` stays off the website) |
| Worked with | A moving strip of company logos in their own colours | `website.worked_with`, or the companies of `experience` |
| Selected engagements | Cards with a big number; "Details" opens the full text | `engagements` with `site.stat`, picked and ordered by `website.engagements` |
| Experience | One block per company; every role opens to show its bullets and tech | `experience` |
| Skills and education | Side by side; skill groups as chips or lines of text | `skills`, `website.skill_chips`, `education`, `certifications` |
| Projects, photos, hackathons | Optional extras | `website.projects`, `website.photos`, `website.hackathons` |
| Contact | "Email me" and LinkedIn buttons, and a link to request the CV | `person.contact_text`, `email`, `linkedin` |

The website shows only what it needs. The e-mail address is stored encoded and put together only when a visitor clicks, so robots cannot harvest it from the HTML or the JavaScript. The phone number stays in the PDFs, so there is no CV download: visitors ask for the CV by e-mail instead. `website.logos: false` replaces every logo with initials in one step. The full field reference is in [cv/README.md](cv/README.md).

<p align="center">
  <img src="docs/themes.jpg" alt="The example website in light mode, dark mode and on a phone in both" width="100%">
</p>

## Quick start

**Prerequisites:** Node.js 22.12 or newer (`pnpm test` needs 22.18 or newer) and [pnpm](https://pnpm.io). Python 3.9 or newer is only needed for `pnpm avatar`.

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
pnpm avatar my-photo.jpg                   # optional: the hair pop-out portrait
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

---

## Details

<details>
<summary><b>Customising</b>: content, colours, fonts and blog posts</summary>

<br>

| What | Where |
| --- | --- |
| Profile, experience, skills, education, projects, photos, links | `cv/private/cv.yaml` (see `cv/example/cv.yaml`) |
| CV variants: order, wording, hidden roles, page limit | `cv/private/profiles/*.yaml` |
| Home page sections, their order and the engagement cards | `website.sections` and `website.engagements` in `cv.yaml` |
| Big numbers below the hero and the moving logo strip | `highlights` and `website.worked_with` in `cv.yaml` |
| Website and PDF images | `cv/private/public/` and `cv/private/assets/` |
| Profile photo for the website and the PDFs | `pnpm avatar <photo>` |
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

</details>

<details>
<summary><b>Commands</b></summary>

<br>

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
| `pnpm docs:images` | Build the example and render the README images in `docs/` from it (replaces `dist/`: run `pnpm build` before you deploy) |
| `pnpm check:leaks` | Check the working tree for private words |
| `pnpm check:leaks:history` | Check every commit on branches, tags and remote branches |
| `pnpm hooks:install` | Install the leak check git hooks |
| `pnpm cv:backup` | Encrypt `cv/private/` into `cv/vault/` with age |
| `pnpm cv:restore --identity <key>` | Decrypt the backup into an empty `cv/private/` |

</details>

<details>
<summary><b>Deployment</b>: GitHub Pages or any static host</summary>

<br>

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

</details>

<details>
<summary><b>Project structure</b></summary>

<br>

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
├── check-dist.mjs        link check for the built site
└── readme-images.mjs     README images from the example site (pnpm docs:images)
src/
├── data/                 resume.tsx (maps the generated data), config.ts, cv-types.ts
├── components/           UI components
├── content/blog/         MDX blog posts
├── layouts/              page layout and meta tags
├── styles/               global.css: Tailwind and fonts
├── lib/                  url(), pagination and blog helpers
└── pages/                home page, blog list and posts
tests/                    unit tests (node --test)
docs/                     README images, made by pnpm docs:images
```

</details>

## Credits

- Based on [Starfolio](https://github.com/webrating/starfolio) (MIT), an Astro portfolio template, which is inspired by [dillionverma/portfolio](https://github.com/dillionverma/portfolio).
- [Astro](https://astro.build), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com), [Playwright](https://playwright.dev) and [age](https://age-encryption.org).
- The portrait cut-out uses [rembg](https://github.com/danielgatis/rembg) with the IS-Net model.
- [Inter](https://rsms.me/inter/) by Rasmus Andersson, SIL Open Font License 1.1.

## License

[MIT](LICENSE). The bundled Inter font is under the [SIL Open Font License](cv/assets/fonts/OFL.txt).
