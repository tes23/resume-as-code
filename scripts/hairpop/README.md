# hairpop: the hair pop-out profile photo

Turns any profile photo into the image the website and the PDF CVs use: the face sits in a circle with a thin white ring, and the top of the hair rises out of the circle (520 × 600 px, transparent surround).

| Photo in | Avatar out |
|---|---|
| any head-and-shoulders photo | `public/<avatar>.webp` for the website, `assets/photo-cutout.png` for the PDFs |

Everything runs on your machine: the person is cut out with [rembg](https://github.com/danielgatis/rembg) (IS-Net segmentation, followed by alpha matting so that no background stays between the strands of hair). The photo is never uploaded.

## Use

```bash
pnpm avatar path/to/photo.jpg            # writes both files into your CV folder
pnpm avatar                              # same, photo from <your CV folder>/assets/photo-source.jpg
pnpm avatar photo.jpg --mirror-pdf       # flip the PDF copy so the person faces the text
pnpm avatar photo.jpg --zoom 1.5 --crop-top 0.03
pnpm cv                                  # rebuild the website data and the PDFs
```

The target folder is the one `pnpm cv` uses: `$CV_DIR`, else `cv/private/`, else `cv/example/`. The website file name is `person.avatar` from your `cv.yaml` (default `avatar.webp`). The tracked example in `cv/example/` is protected; add `--force-example` to overwrite it on purpose.

The example photos were made this way, from `cv/example/assets/photo-source.jpg`:

```bash
CV_DIR=cv/example pnpm avatar --force-example --mirror-pdf --zoom 1.23 --crop-top=-0.015
```

Raw mode writes one file anywhere and ignores the CV folder:

```bash
pnpm avatar photo.jpg -o avatar.webp
pnpm avatar photo.jpg -o avatar.png --mirror
pnpm avatar photo.jpg --cutout-only -o cutout.png
```

First run: a private Python virtualenv is created in `.venv-hairpop/` (gitignored), the dependencies are installed there and the model (~180 MB) is downloaded once to your home folder (`~/.rembg` or `~/.u2net`, depending on the rembg version). Python 3.9 or newer is required. On Debian and Ubuntu, also install the `python3-venv` package.

## Example: from your photo to the finished CV

You have a photo of yourself, `~/Pictures/me.jpg`: head and shoulders, roughly square. Use an ordinary photo with its background, not an already cut-out one, because the background is what fills the circle.

1. Create your own CV folder, if you do not have one yet:

   ```bash
   cp -r cv/example cv/private
   ```

2. Check these two lines under `person:` in `cv/private/cv.yaml`. With `circle` instead of `cutout`, the website would crop the hair off again.

   ```yaml
   avatar: /avatar.webp
   avatar_style: cutout
   ```

3. Keep the original next to your data and make the avatar:

   ```bash
   cp ~/Pictures/me.jpg cv/private/assets/photo-source.jpg
   pnpm avatar
   ```

   This writes two files and prints their paths:

   ```
   cv/private/public/avatar.webp          the website
   cv/private/assets/photo-cutout.png     the PDF CVs
   ```

4. Look at the result. If the framing is off, run it again with other values until you like it:

   ```bash
   pnpm avatar --crop-top 0.02      # the top of the hair is cut off
   pnpm avatar --zoom 1.5           # the face is too small
   pnpm avatar --zoom 1.2           # the face is too big, or the hair is cut off at the sides
   pnpm avatar --crop-top=-0.015    # more head room than the photo has (negative values need the "=")
   pnpm avatar --shift-x 0.05       # move the face to the right
   ```

   Options can be combined. Each run overwrites the two files and starts from your original, so repeat the options you want to keep.

5. The website shows the photo to the right of the text, the PDF to the left of the name. To face the text in both, add `--mirror-pdf` if you look towards the left side of the photo, or `--mirror-site` if you look towards the right side.

6. Build and check:

   ```bash
   pnpm cv      # website data and PDFs in cv/dist/
   pnpm dev     # http://localhost:4321
   ```

## Tuning

Best input: a roughly square head-and-shoulders photo, face in the middle, with some space above the head.

| Option | Default | Effect |
|---|---|---|
| `--zoom` | 1.3834 | photo width ÷ canvas width; higher = tighter on the face |
| `--crop-top` | 0.0521 | fraction of the photo cropped off the top; lower = more head room |
| `--shift-x` | 0 | horizontal shift as a fraction of the canvas width |
| `--width` / `--height` | 520 / 600 | canvas size; circle diameter = width, `height − width` = head room |
| `--ring-width` / `--ring-opacity` / `--no-ring` | 5.1 / 0.78 / – | white ring, the same on every output |
| `--popout-below` | circle centre | the person is only drawn outside the circle above this y, so shoulders never leak out |
| `--model` | `isnet-general-use` | any rembg model, for example `u2net_human_seg` |
| `--no-matting` | – | skip the edge refinement of the cut-out (faster, rougher edge) |
| `--mirror`, `--mirror-site`, `--mirror-pdf` | – | flip all outputs, or only the website or PDF file |
| `--save-cutout FILE` / `--cutout FILE` | – | keep the raw cut-out, or reuse one and skip the AI step |

Hair cut off at the top: lower `--crop-top`. Head too small: raise `--zoom`.

## How it works

1. `rembg` cuts the person out of the photo and refines the edge (photos larger than 1600 px are scaled down first).
2. Photo and cut-out are scaled and shifted identically onto the canvas.
3. A circle (diameter = canvas width, touching the bottom edge) shows the photo, with a white ring.
4. The cut-out is drawn on top outside the circle, above the circle's centre line, fading out towards it. That is the pop-out.

## Licences

Part of this repository (MIT). Dependencies keep their own licences: rembg (MIT), onnxruntime (MIT), PyMatting (MIT), OpenCV (Apache-2.0), Pillow (HPND), NumPy (BSD). The IS-Net model weights are Apache-2.0. Only use photos you have the right to use.
