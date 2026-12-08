#!/usr/bin/env python3
"""
hairpop – turn a profile photo into a "hair pop-out" avatar.

The photo is shown inside a circle with a thin white ring, while the top of the
head/hair is allowed to rise out of the circle. Output is a transparent
WebP/PNG for websites, CVs and social profiles.

    python hairpop.py photo.jpg -o avatar.webp
    python hairpop.py photo.jpg -o avatar.png --mirror
    python hairpop.py photo.jpg --cutout-only -o cutout.png
    python hairpop.py photo.jpg --site-out public/avatar.webp --pdf-out assets/photo-cutout.png --mirror-pdf

Everything runs locally (rembg / IS-Net segmentation with alpha matting). The photo
is never uploaded anywhere. Licence: MIT.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps


MODEL = "isnet-general-use"
# Larger photos are scaled down first: alpha matting needs a lot of memory, and the
# avatar is far smaller than this anyway.
MAX_SIDE = 1600


def segment(img: Image.Image, model: str = MODEL, matting: bool = True) -> Image.Image:
    """Return an RGBA cut-out of the person (background transparent).

    Alpha matting refines the edge of the mask, so that the background between
    loose strands of hair does not come along.
    """
    try:
        from rembg import new_session, remove
    except ImportError:
        sys.exit("rembg is not installed. Run:  pip install -r requirements.txt")
    options = {}
    if matting:
        options = dict(
            alpha_matting=True,
            alpha_matting_foreground_threshold=240,
            alpha_matting_background_threshold=15,
            alpha_matting_erode_size=15,
        )
    return remove(img.convert("RGB"), session=new_session(model), **options)


def _affine(arr: np.ndarray, scale: float, tx: float, ty: float, size: tuple[int, int]) -> np.ndarray:
    import cv2

    m = np.float32([[scale, 0, tx], [0, scale, ty]])
    interp = cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR  # AREA avoids aliasing on big photos
    return cv2.warpAffine(arr.astype(np.float32), m, size, flags=interp, borderValue=0)


def compose(
    photo: Image.Image,
    cutout: Image.Image,
    width: int = 520,
    height: int = 600,
    zoom: float = 1.3834,
    crop_top: float = 0.0521,
    shift_x: float = 0.0,
    ring_width: float = 5.1,
    ring_alpha: float = 200 / 255,
    popout_below: float | None = None,
    no_ring: bool = False,
) -> Image.Image:
    """
    Build the avatar on a width x height canvas.

    The circle has diameter = width and sits at the bottom of the canvas, so the
    top (height - width) pixels are head-room for the hair.

    zoom        photo width relative to canvas width (1.383 = photo is 38 % wider
                than the circle; larger = tighter crop on the face)
    crop_top    fraction of the (scaled) photo height cropped off the top
    shift_x     horizontal shift, fraction of canvas width (+ = move photo right)
    popout_below  y (px) below which the cut-out is NOT drawn outside the circle;
                default = circle centre, so shoulders never leak out of the circle
    """
    # +0.2..0.26 px: sub-pixel calibration of the circle against the reference avatar
    r = width / 2.0 + 0.21
    cx, cy = width / 2.0 + 0.25, height - width / 2.0 + 0.26
    popout_below = height - width / 2.0 if popout_below is None else popout_below

    pw, ph = photo.size
    scale = zoom * width / pw
    tx = (width - pw * scale) / 2.0 + shift_x * width
    ty = -crop_top * ph * scale

    P = _affine(np.asarray(photo.convert("RGBA")), scale, tx, ty, (width, height))
    C = _affine(np.asarray(cutout.convert("RGBA")), scale, tx, ty, (width, height))

    yy, xx = np.mgrid[0:height, 0:width] + 0.5
    d = np.hypot(xx - cx, yy - cy)
    outer = np.clip(r - d + 0.5, 0, 1)
    inner = np.clip(r - ring_width - d + 0.5, 0, 1)
    ring_a = (outer - inner) * (0 if no_ring else ring_alpha)
    if no_ring:
        inner = outer

    # base layer = photo disc + white ring
    base_a = inner + ring_a * (1 - inner)
    base_rgb = (P[..., :3] * inner[..., None] + 255 * ring_a[..., None] * (1 - inner[..., None])) / np.maximum(base_a[..., None], 1e-6)

    # subject (hair) layer, only above the pop-out line, fading out towards it so that
    # hair crossing the ring does not end in a straight edge
    fade = np.clip((popout_below - yy) / (0.08 * width), 0, 1)
    s_a = C[..., 3] / 255.0 * fade
    a = s_a + base_a * (1 - s_a)
    rgb = (C[..., :3] * s_a[..., None] + base_rgb * base_a[..., None] * (1 - s_a[..., None])) / np.maximum(a[..., None], 1e-6)

    out = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def main() -> None:
    ap = argparse.ArgumentParser(description="Create a hair pop-out profile picture from a photo.")
    ap.add_argument("photo", type=Path, help="input photo (jpg/png/webp), ideally a square head-and-shoulders shot")
    ap.add_argument("-o", "--out", type=Path, default=None, help="output file (.webp or .png); default: <photo>-hairpop.webp (not used with --site-out/--pdf-out)")
    ap.add_argument("--cutout-only", action="store_true", help="only write the transparent person cut-out (no circle)")
    ap.add_argument("--save-cutout", type=Path, default=None, help="additionally save the raw cut-out PNG here")
    ap.add_argument("--cutout", type=Path, default=None, help="use an existing cut-out PNG instead of running segmentation")
    ap.add_argument("--model", default=MODEL, help=f"rembg model (default: {MODEL})")
    ap.add_argument("--no-matting", action="store_true", help="skip the alpha matting of the cut-out edge")
    ap.add_argument("--width", type=int, default=520, help="canvas width = circle diameter (px)")
    ap.add_argument("--height", type=int, default=600, help="canvas height; height-width = head-room for the hair")
    ap.add_argument("--zoom", type=float, default=1.3834, help="photo width / canvas width (default 1.3834)")
    ap.add_argument("--crop-top", type=float, default=0.0521, help="fraction of the photo height cropped off the top")
    ap.add_argument("--shift-x", type=float, default=0.0, help="horizontal shift as fraction of the canvas width")
    ap.add_argument("--ring-width", type=float, default=5.1, help="white ring width (px)")
    ap.add_argument("--ring-opacity", type=float, default=200 / 255, help="white ring opacity 0..1")
    ap.add_argument("--no-ring", action="store_true", help="draw no ring")
    ap.add_argument("--popout-below", type=float, default=None, help="y limit for the pop-out (px); default = circle centre")
    ap.add_argument("--mirror", action="store_true", help="flip the result horizontally")
    ap.add_argument("--site-out", type=Path, default=None, help="also/instead write the website avatar here (.webp/.png)")
    ap.add_argument("--pdf-out", type=Path, default=None, help="also/instead write the CV/PDF photo here (.png)")
    ap.add_argument("--mirror-site", action="store_true", help="flip the --site-out file horizontally")
    ap.add_argument("--mirror-pdf", action="store_true", help="flip the --pdf-out file horizontally")
    ap.add_argument("--quality", type=int, default=92, help="WebP quality")
    a = ap.parse_args()

    photo = ImageOps.exif_transpose(Image.open(a.photo)).convert("RGB")
    if a.cutout:
        cut = Image.open(a.cutout).convert("RGBA")  # must have the same size as the photo
    else:
        photo.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)  # only ever shrinks
        cut = segment(photo, a.model, not a.no_matting)
    if a.save_cutout:
        cut.save(a.save_cutout)

    if a.cutout_only:
        res = cut
    else:
        res = compose(photo, cut, a.width, a.height, a.zoom, a.crop_top, a.shift_x,
                      a.ring_width, a.ring_opacity, a.popout_below, a.no_ring)

    def write(img: Image.Image, path: Path, mirror: bool) -> None:
        if mirror:
            img = ImageOps.mirror(img)
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.suffix.lower() == ".webp":
            img.save(path, quality=a.quality, method=6)
        else:
            img.save(path)
        print(f"saved {path}  ({img.width}x{img.height})")

    targets = []
    if a.site_out:
        targets.append((a.site_out, a.mirror_site or a.mirror))
    if a.pdf_out:
        targets.append((a.pdf_out, a.mirror_pdf or a.mirror))
    if not targets:
        targets.append((a.out or a.photo.with_name(a.photo.stem + "-hairpop.webp"), a.mirror))
    for path, mirror in targets:
        write(res, path, mirror)


if __name__ == "__main__":
    main()
