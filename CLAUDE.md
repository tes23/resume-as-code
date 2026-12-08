## CV and website content

All personal content comes from one folder: `cv/private/` (the owner's data, gitignored) or, when that does not exist, `cv/example/` (a fictional example). See `cv/README.md`.

* Edit `cv.yaml` and the files in `profiles/`, then run `pnpm cv`. Never edit `src/data/cv.generated.json`, `public/_cv/` or anything in `cv/dist/` by hand: they are generated.
* Keep each CV variant within its `max_pages` (default 2). `pnpm cv` reports `TOO LONG` otherwise. Shorten `cv_bullets` and `cv_text` first.
* Do not invent facts or numbers in a CV. If something is missing, ask instead.
* If `cv/private/CLAUDE.md` exists, follow its rules when editing the private data (for example the owner's writing style).

## Privacy

* Never copy anything from `cv/private/` into tracked files, commit messages or pull requests. The public repository only contains the fictional example.
* Run `pnpm check:leaks` before committing. It compares the changes with the owner's private word list and reports matches as file and line only.
* The website data must contain only what the site shows. The phone number belongs in the PDFs and the master CV only.

## Code

* Internal links and asset paths in components go through `url()` from `src/lib/url.ts`, so the site works under a base path such as GitHub Pages.
* Run `pnpm test`, and for site changes `CV_DIR=cv/example pnpm build` followed by `pnpm check:dist`.
* The profile photo comes from `pnpm avatar <photo>` (`scripts/hairpop/`): do not edit `photo-cutout.png` or the website avatar by hand, and never commit a real photo outside `cv/private/`.
