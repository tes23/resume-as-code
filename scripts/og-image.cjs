/**
 * Draws the Open Graph card (the image of a link preview) from the person data in cv.yaml:
 * name, headline, site address and photo. Rendered with Chromium (Playwright), like the PDFs.
 * Without Chromium the build keeps the generic public/og_image.png.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const FONTS = path.join(ROOT, "cv", "assets", "fonts");
const CACHE = path.join(ROOT, "node_modules", ".cache", "resume-as-code");
const WIDTH = 1200;
const HEIGHT = 630;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** "https://example.com/" becomes "example.com". */
const hostOf = (url) => String(url ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "");

const MIME = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const dataUri = (file) => `data:${MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream"};base64,${fs.readFileSync(file).toString("base64")}`;

/** @font-face rules for the bundled Inter, embedded so the page needs no file access. */
function fontCss() {
  const face = (weight, file) => `@font-face{font-family:Inter;font-weight:${weight};src:url(${dataUri(path.join(FONTS, file))}) format("woff2")}`;
  return face(400, "Inter-Regular.woff2") + face(600, "Inter-SemiBold.woff2") + face(700, "Inter-Bold.woff2");
}

/**
 * The HTML of the card. `avatarUri` is a data URI or "" (no photo). `avatarStyle` is "cutout" (the image
 * is shown as it is, the hair may stick out) or "circle" (any square photo is cropped to a circle).
 */
function ogCardHtml({ name, headline = "", siteUrl = "", avatarUri = "", avatarStyle = "circle", css = "" }) {
  const photo = avatarUri
    ? avatarStyle === "cutout"
      ? `<img class="cutout" src="${avatarUri}">`
      : `<img class="circle" src="${avatarUri}">`
    : "";
  const nameSize = String(name).length > 24 ? 60 : 76;
  const headSize = String(headline).length > 60 ? 28 : 34;
  return `<!doctype html><meta charset="utf-8"><style>${css}
*{box-sizing:border-box;margin:0}
body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;position:relative;font-family:Inter,sans-serif;background:#fafafa;color:#0a0a0a}
.dots{position:absolute;inset:0;background-image:radial-gradient(#d4d4d8 1.6px,transparent 1.7px);background-size:14px 14px;-webkit-mask-image:linear-gradient(180deg,#000 0%,transparent 62%);mask-image:linear-gradient(180deg,#000 0%,transparent 62%)}
.txt{position:absolute;left:80px;top:0;bottom:0;width:${photo ? 620 : 1040}px;display:flex;flex-direction:column;justify-content:center}
.name{font-size:${nameSize}px;line-height:1.04;font-weight:700;letter-spacing:-0.025em}
.head{margin-top:22px;font-size:${headSize}px;line-height:1.3;color:#52525b;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.url{position:absolute;left:80px;bottom:52px;font-size:24px;color:#a1a1aa;font-weight:600}
.cutout{position:absolute;right:70px;bottom:0;height:470px}
.circle{position:absolute;right:90px;top:125px;width:380px;height:380px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 6px #fff,0 12px 40px rgba(0,0,0,.18)}
</style><div class="dots"></div>
<div class="txt"><div class="name">${esc(name)}</div>${headline ? `<div class="head">${esc(headline)}</div>` : ""}</div>
${siteUrl ? `<div class="url">${esc(hostOf(siteUrl))}</div>` : ""}${photo}`;
}

/** The photo file named by person.avatar, or null when there is none. */
function avatarFile(person, dir) {
  const a = person.avatar;
  if (!a || typeof a !== "string" || !a.startsWith("/") || a.startsWith("//")) return null;
  const file = path.join(dir, "public", a);
  return fs.existsSync(file) ? file : null;
}

/**
 * Writes the card to `out`. Returns true when the file was written (new or from the cache) and false when
 * there was no name or Chromium is not available. The cache is keyed by the finished HTML, so it renews
 * itself whenever the name, headline, address or photo changes.
 */
async function generateOgImage({ person, dir, out }) {
  if (!person || !person.name) return false;
  const file = avatarFile(person, dir);
  const html = ogCardHtml({
    name: person.name,
    headline: person.headline,
    siteUrl: person.site_url,
    avatarUri: file ? dataUri(file) : "",
    avatarStyle: person.avatar_style === "cutout" ? "cutout" : "circle",
    css: fontCss(),
  });
  const key = crypto.createHash("sha1").update(html).digest("hex").slice(0, 16);
  const cached = path.join(CACHE, `og-${key}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (fs.existsSync(cached)) {
    fs.copyFileSync(cached, out);
    return true;
  }
  let browser;
  try {
    browser = await require("playwright").chromium.launch();
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({ type: "png" });
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(cached, png);
    fs.writeFileSync(out, png);
    return true;
  } catch (e) {
    console.warn(`og image: skipped (${String(e.message).split("\n")[0]}). Using public/og_image.png. Run: pnpm exec playwright install chromium`);
    return false;
  } finally {
    if (browser) await browser.close();
  }
}

module.exports = { hostOf, ogCardHtml, avatarFile, generateOgImage };
