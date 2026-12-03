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
| PDF CVs | `cv/dist/*.pdf` | One per profile in `<source>/profiles/`, with and without photo |

* `pnpm cv --site` builds only the website data and the master CV (no browser needed). `pnpm dev` and `pnpm build` run it first.
* `pnpm cv --only employee` builds the PDFs of one profile.
* Each CV must fit `max_pages` (default 2). The script first shrinks the font slightly (down to 8.8 pt), then reports `TOO LONG`. Shorten `cv_bullets` and `cv_text`, or hide roles in the profile.
* The website data contains only what the site shows. The phone number is used in the PDFs and the master CV, never on the website.

## Folder layout

```
cv/private/                  (or cv/example/)
├── cv.yaml                  all content
├── profiles/*.yaml          CV variants
├── assets/photo-cutout.png  photo for the PDFs (transparent PNG)
└── public/                  images for the website, referenced as "/name.png" in cv.yaml
```

## What goes where in `cv.yaml`

`cv/example/cv.yaml` has comments on every block. In short:

* `person`: name, headline, tagline, contact details, `site_url`, the website texts and the avatar (`avatar_style: circle` or `cutout`).
* `summary`: paragraphs for the website and the CVs. Markdown links work on the website and become plain text in the PDFs.
* `engagements`: the "Selected engagements" block. `text` is the full version, `cv_text` the short one for the PDFs.
* `experience`: employers (`org`, `period_text`, `note`, `logo`) with `roles`. Per role:
  * `bullets`: the full text, used on the website and in the master CV.
  * `cv_bullets`: the condensed text for the PDFs. If absent, `bullets` is used. `[[Tech: ...]]` renders as a grey inline note.
  * `tech`: technology line.
  * `cv: false` hides the role from every CV. `site:` overrides company, link, badges and logo on the website.
* `skills`: `cv_text` shortens an entry for the PDFs, `cv: false` keeps it on the website only.
* `skill_badges`: badges on the website. Known names get an icon (see `src/data/resume.tsx`).
* `education`, `certifications`, `languages`, `interests`.
* `ai_projects` (optional): a free section for the master CV with `heading`, `items` (`title`, `text`) and `todo`.
* `website` (optional): `blog`, extra `social` links, `projects`, `hackathons` and `photos`. A website section without data is hidden. `blog` defaults to off.

## Creating a CV variant

Copy a file in `profiles/`, change `id`, `file_prefix`, `headline`, `tagline`, and optionally `summary`, the order of `engagements`, `sections` and `hide_roles`. Run `pnpm cv`.

A profile can only reorder and select. To word something differently in one variant, use that profile's `summary`, or add the wording to `cv.yaml` and choose with `hide_roles`.

## Encrypted backup (optional)

`cv/private/` never goes to git as plain text. To keep an off-machine copy, encrypt it with [age](https://age-encryption.org):

```bash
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

Matches are shown as file and line, never the word itself. Without a word list the check does nothing. `CV_LEAK_WORDLIST` points to a list somewhere else.
