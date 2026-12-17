# CV system: one YAML source, a website and PDF CVs

One folder of YAML is the single source of truth for the website and every CV variant.

| Folder | What it is | In git |
|---|---|---|
| `cv/example/` | A fictional example (Elena Everhart). Used when there is no private data. | yes |
| `cv/private/` | Your own data. Same layout as `cv/example/`. | no, ignored |
| `cv/vault/` | Optional encrypted backup of `cv/private/` (see below). | its own repository |
| `cv/assets/fonts/` | Inter, embedded in the PDFs (SIL Open Font License, `OFL.txt`). | yes |

The build uses the first of these that has a `cv.yaml`: the folder in `$CV_DIR`, then `cv/private/`, then `cv/example/`.

## Getting started

```bash
pnpm install
pnpm exec playwright install --with-deps chromium   # once, only needed for the PDFs
cp -r cv/example cv/private                          # then replace everything in cv/private/ with your data
pnpm cv                                              # website data, master CV and PDFs
pnpm dev                                             # preview the site
```

## Outputs

| Output | Where | Used for |
|---|---|---|
| Website data | `src/data/cv.generated.json` | Read by `src/data/resume.tsx`. Generated, not committed. |
| Website images | `public/_cv/` | Copy of `<source>/public/`. Generated, not committed. |
| Master CV | `cv/dist/master-cv.md` | Everything in `cv.yaml` in one readable Markdown file |
| PDF CVs | `cv/dist/*.pdf` | One per profile in `<source>/profiles/`, with and/or without photo |

* `pnpm cv --site` builds only the website data and the master CV (no browser needed). `pnpm dev` and `pnpm build` run it first.
* `pnpm cv --cv` is the opposite: it builds only the master CV and the PDFs and leaves the website data and `public/_cv/` untouched. It cannot be combined with `--site`.
* `pnpm cv --only employee` builds the PDFs of one profile. Add `--cv` to skip the website data as well: `pnpm cv --cv --only employee`.
* Each CV must fit `max_pages` (default 2). The script first shrinks the font slightly (down to 8.8 pt), then reports `TOO LONG`. Shorten `cv_bullets` and `cv_text`, or hide roles in the profile.
* The website data contains only what the site shows. The phone number is used in the PDFs and the master CV, never on the website.
* The e-mail address is never plain text on the website. The build stores it encoded, and the page decodes it only when a visitor clicks an e-mail button, so robots that harvest addresses from HTML and JavaScript cannot read it. This is obfuscation, not encryption. The site offers no CV download, because the PDFs hold the phone number. The contact block links "Need my CV? Request it by e-mail", which opens a mail with a ready subject instead.

## Folder layout

```
cv/private/                  (or cv/example/)
├── cv.yaml                  all content
├── profiles/*.yaml          CV variants
├── assets/photo-cutout.png  photo for the PDFs (transparent PNG, see Photos)
├── public/                  images for the website, referenced as "/name.png" in cv.yaml
├── check-leaks.txt          optional, see Leak check
└── age-recipients.txt       optional, see Encrypted backup
```

## What goes where in `cv.yaml`

`cv/example/cv.yaml` has comments on every block. In short:

* `person`: name, headline, tagline, contact details, `site_url`, the website texts, the avatar (`avatar_style: circle` or `cutout`) and optionally `og_image` (see Link preview image). On the website, `availability` is the badge above the name, `hero_text` the lines below it (a line break in the YAML is kept), `contact_text` the text of the contact block. `email` and `linkedin` give the buttons in the hero, the contact block and the navigation bar.
* `summary`: paragraphs for the website and the CVs. Markdown links work on the website and become plain text in the PDFs. On the website the first paragraph is shown larger. Write a paragraph as `{ text: ..., site: false }` to keep it off the website (for example numbers the highlights already show) or with `cv: false` to keep it out of the PDFs. The PDFs join the paragraphs into one, so splitting a paragraph does not change them. The master CV has every paragraph.
* `highlights`: big numbers (`stat`, `label`) in a strip below the website hero. The master CV lists them too.
* `engagements`: the "Selected engagements" block. `text` is the full version, `cv_text` the short one for the PDFs. An optional `site:` block (`stat`, `stat_label`, `from`, `to`) makes the engagement a card on the website: `stat` is the big number or word, `stat_label` explains it, `to: present` shows an "Ongoing" badge. The card shows the stat, the title and the period, and its "Details" button opens the full `text`. `cv_text` is never shown on the website. Without `website.engagements`, the website shows every engagement that has `site.stat`, in `cv.yaml` order, except `selected: false`. A title written as `Name, Organisation` shows the organisation on the card, or set `site.name` and `site.org`.
* `experience`: employers (`org`, `location`, `period_text`, `note`, `href`, `logo`) with `roles`. `qualifier` adds a label such as "agency" in the PDFs, `full_note` is a longer note for the master CV. On the website, neighbouring roles of the same company form one block with the logo, the name and the dates (the employer's `start` and `end` when the block has all its roles, otherwise the span of the roles). Each role opens to show its `bullets` and `tech`. Per role:
  * `bullets`: the full text, used on the website and in the master CV.
  * `cv_bullets`: the condensed text for the PDFs. If absent, `bullets` is used. `[[Tech: ...]]` renders as a grey inline note.
  * `tech`: technology line, comma separated. The website shows each item as a chip.
  * `cv: false` hides the role from every CV. `site:` overrides company, link and logo on the website; a role with another `site.company` gets its own block, for example client work done through an agency.
* `skills`: `cv_text` shortens an entry for the PDFs, `cv: false` keeps it on the website only.
* `skill_badges`: badges on the website. Known names get an icon (see `src/data/resume.tsx`).
* `education`, `certifications`, `languages`, `interests`. On the website a period with the same start and end year shows one year. An `education` or `certifications` entry can have a `logo` for the website: an image in `public/`, written like the avatar (`/logos/acme.svg`), or a full URL.
* `ai_projects` (optional): a free section for the master CV with `heading`, `items` (`title`, `text`) and `todo`.
* `website` (optional): the website works like one more profile.
  * `sections`: the home page sections and their order, from `highlights`, `about`, `worked_with`, `engagements`, `experience`, `skills`, `education`, `projects`, `photos`, `hackathons` and `contact`. Without it, all of them in this order. A listed section without data is still hidden. `skills` and `education` next to each other share one row on wide screens.
  * `engagements`: the ids of the engagement cards, in order, the same as `engagements` in a profile. A listed engagement needs `site.stat` and is shown even with `selected: false`.
  * `worked_with`: the moving logo strip below About. Each item has a `name` and optionally `logo`, `logo_dark` (for dark mode; without it the logo sits on a light plate), `show_name: true` (the name next to the logo, useful for a mark without text) and `scale` (size correction). Logos keep their colours and proportions; their height follows their shape so wide and square logos look about the same size. Without `worked_with`, the companies of `experience` with their logos and names are used. The strip stops under the pointer and stands still for visitors who prefer reduced motion. Logos work best as SVG or as PNG with a transparent background.
  * `skill_chips`: labels of `skills` groups to show as chips (the `text` split at commas, a known name gets its icon). The other groups stay lines of text.
  * `logos: false` hides every logo on the website (experience, education, the logo strip); the lists show initials instead.
  * `blog` (default off), `footer` (one Markdown line at the bottom of the home page), extra `social` links, `projects`, `hackathons` and `photos`.

## Photos

The website and the PDFs use separate files:

| File | Used by |
|---|---|
| `public/<name>`, set in `person.avatar` | the website |
| `assets/photo-cutout.png` | the PDFs with a photo |

On the website, `avatar_style: circle` crops any square photo into a circle. `avatar_style: cutout` shows the image as it is, so you can let the hair overlap the circle. The PDFs always show the file as it is, so `photo-cutout.png` needs the cut-out format:

* 520 × 600 pixels (or the same ratio) with a transparent surround. `photo-cutout.png` must be a PNG, the website image can also be a WebP.
* A circle as wide as the image, touching the bottom edge. The photo background is part of the image, inside this circle.
* The 80 pixels above the circle are transparent, except for what should stick out, for example hair.

`pnpm avatar <photo>` makes both files from one ordinary photo: it cuts the person out, builds the circle with the hair pop-out and writes `public/<person.avatar>` and `assets/photo-cutout.png` into the folder `pnpm cv` uses (never into the tracked example unless you add `--force-example`). It needs Python 3.9 or newer and sets up its own virtualenv on the first run; see `scripts/hairpop/README.md` for the options. Use `--mirror-pdf` or `--mirror-site` to flip one of the files.

`cv/example/` shows both files. The website photo sits to the right of the text and the PDF photo to the left of the name, so the example mirrors the PDF copy to make the person face the text in both.

## Link preview image

The image that chat apps and social networks show when someone shares a link to the site (the `og:image` tag):

1. `person.og_image`, a 1200 × 630 image in `public/`, is used as it is.
2. Without it, `pnpm cv --site` (so also `pnpm dev` and `pnpm build`) draws a card from `person.name`, `headline`, `site_url` and the avatar, with the bundled Inter font. It needs Chromium, the same as the PDFs. The result is cached in `node_modules/.cache/` and drawn again only when one of these values changes.
3. Without Chromium the build prints a warning and the site uses the generic `public/og_image.png`.

The GitHub Pages workflow has no Chromium, so the live example uses the generic image.

## Creating a CV variant

Copy a file in `profiles/`, change `id`, `file_prefix`, `headline`, `tagline`, and optionally `summary`, the order of `engagements`, `sections` and `hide_roles`. Run `pnpm cv`.

`photo` chooses the PDFs to build: `[false]` without photo (the default), `[true]` with photo, `[false, true]` both. The file with a photo gets the `_photo` suffix. `max_pages` sets the page limit.

A profile can only reorder and select. To word something differently in one variant, use that profile's `summary`, or add the wording to `cv.yaml` and choose with `hide_roles`.

## Encrypted backup (optional)

`cv/private/` never goes to git as plain text. To keep an off-machine copy, encrypt it with [age](https://age-encryption.org):

```bash
mkdir -p ~/age-keys
age-keygen -o ~/age-keys/cv.key                         # keep the secret key outside the repository
age-keygen -y ~/age-keys/cv.key > cv/private/age-recipients.txt
pnpm cv:backup                                          # writes cv/vault/cv-private.tar.gz.age if anything changed
pnpm cv:restore --identity ~/age-keys/cv.key            # into an empty cv/private/
```

`cv/vault/` can be its own git repository with a private remote: it only ever holds the encrypted file. Backups need `age` and GNU tar (macOS: `brew install age gnu-tar`). Add a second recipient line, for example an offline backup key, so that losing one key does not lock you out.

## Leak check

List words that must never appear in the public repository in `cv/private/check-leaks.txt`, one per line: your name, employers, e-mail, phone number, customer names. Lines starting with `#` are comments. Matching ignores case.

```bash
pnpm hooks:install          # once: check every commit (staged files and the message)
pnpm check:leaks            # check the whole working tree
pnpm check:leaks:history    # check every commit on branches, tags and remote branches
```

An existing git hook is not overwritten: the installer prints the line to add to it. Matches are shown as file and line, never the word itself. Without a word list the check does nothing. `CV_LEAK_WORDLIST` points to a list somewhere else.
