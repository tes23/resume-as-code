// Renders the README images in docs/ from the example site, so they always show the current look.
// Usage: pnpm docs:images
// It builds the example (CV_DIR=cv/example: website data, PDFs and site), serves dist/ on a local port,
// takes screenshots with Playwright and lays them out in small HTML pages, which are saved as JPEGs.
// Only the fictional example is used. Your own data is never part of a README image.
// It replaces dist/ with the example site: run `pnpm build` afterwards before you deploy your own site.
// `--no-build` reuses the example in dist/ and cv/dist/html/ from an earlier run.
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";

const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const DOCS = join(ROOT, "docs");
const EXAMPLE = join(ROOT, "cv", "example");
const PDF_HTML = join(ROOT, "cv", "dist", "html", "Elena_Everhart_Engineering_Manager_CV_photo.html");
const FONTS = join(ROOT, "cv", "assets", "fonts");
const WIDTH = 840; // CSS width of every image; saved at 2x (1680 px)

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: "inherit", env: { ...process.env, CV_DIR: "cv/example" } });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
}

// ------------------------------------------------------------------ build and serve the example
if (!process.argv.includes("--no-build")) {
  run("node", ["scripts/build-cv.cjs", "--only", "employee"]);
  run("pnpm", ["exec", "astro", "build"]);
}
if (!readFileSync(join(DIST, "index.html"), "utf8").includes("Elena")) {
  throw new Error("dist/ does not hold the example site. Run without --no-build.");
}
if (!existsSync(PDF_HTML)) throw new Error(`${PDF_HTML} is missing. Run without --no-build.`);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json", ".xml": "application/xml" };
const server = createServer((req, res) => {
  let file = join(DIST, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!file.startsWith(DIST) || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const SITE = `http://127.0.0.1:${server.address().port}/`;

const shots = mkdtempSync(join(tmpdir(), "readme-images-"));
const browser = await chromium.launch();

// ------------------------------------------------------------------ screenshots of the example
async function sitePage({ width, height, dark = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? "dark" : "light", reducedMotion: "reduce" });
  await ctx.addInitScript((t) => localStorage.setItem("theme", t), dark ? "dark" : "light");
  const page = await ctx.newPage();
  await page.goto(SITE, { waitUntil: "networkidle" });
  // Scroll once so every fade-in has run, then back to the top.
  for (let y = 0; y < 8000; y += 600) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(40); }
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(700);
  return { page, ctx };
}

async function shoot(name, opts, fn) {
  const { page, ctx } = await sitePage(opts);
  await fn(page);
  await ctx.close();
  return join(shots, name);
}

const shot = {};
for (const dark of [false, true]) {
  const t = dark ? "dark" : "light";
  shot[`desktop-${t}`] = await shoot(`desktop-${t}.png`, { width: 1280, height: 800, dark }, (p) => p.screenshot({ path: join(shots, `desktop-${t}.png`) }));
  shot[`mobile-${t}`] = await shoot(`mobile-${t}.png`, { width: 390, height: 844, dark }, (p) => p.screenshot({ path: join(shots, `mobile-${t}.png`) }));
  shot[`hero-${t}`] = await shoot(`hero-${t}.png`, { width: 1100, height: 700, dark }, async (p) => {
    await p.addStyleTag({ content: ".fixed.bottom-4{display:none!important}" });
    const box = await (await p.$("#hero")).boundingBox();
    await p.screenshot({ path: join(shots, `hero-${t}.png`), clip: { x: box.x - 28, y: box.y - 22, width: box.width + 56, height: box.height + 44 } });
  });
}
shot.experience = await shoot("experience.png", { width: 1100, height: 900 }, async (p) => {
  await p.addStyleTag({ content: ".fixed.bottom-4{display:none!important}" });
  await p.locator("#work button[aria-expanded]").first().click();
  await p.waitForTimeout(300);
  await (await p.$("#work")).screenshot({ path: join(shots, "experience.png") });
});
{
  const ctx = await browser.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(`file://${PDF_HTML}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: join(shots, "pdf.png") });
  await ctx.close();
  shot.pdf = join(shots, "pdf.png");
}
const avatar = join(EXAMPLE, "public", "avatar.webp");

// ------------------------------------------------------------------ layouts
const f = (p) => `file://${p}`;
const css = `
@font-face { font-family: Inter; font-weight: 400; src: url(${f(join(FONTS, "Inter-Regular.woff2"))}); }
@font-face { font-family: Inter; font-weight: 600; src: url(${f(join(FONTS, "Inter-SemiBold.woff2"))}); }
@font-face { font-family: Inter; font-weight: 700; src: url(${f(join(FONTS, "Inter-Bold.woff2"))}); }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: ${WIDTH}px; font-family: Inter, sans-serif; color: #1f2328; background: #f6f8fa; -webkit-font-smoothing: antialiased; }
.wrap { padding: 22px 22px 26px; }
h1 { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
.sub { margin-top: 6px; font-size: 12px; color: #57606a; }
.shadow { box-shadow: 0 14px 36px -18px rgba(15, 23, 42, .35), 0 2px 6px rgba(15, 23, 42, .06); }
.browser { border-radius: 10px; overflow: hidden; border: 1px solid #d8dee4; background: #fff; }
.browser .bar { height: 18px; background: #e8ebef; display: flex; gap: 5px; align-items: center; padding-left: 9px; }
.browser .bar i { width: 6px; height: 6px; border-radius: 50%; background: #c4c9d0; }
.browser img, .phone img, .card img { display: block; width: 100%; }
.phone { border-radius: 22px; padding: 6px; background: #1f2328; }
.phone img { border-radius: 17px; }
.label { text-align: center; font-size: 11px; font-weight: 600; margin-top: 8px; }
.eyebrow { font-size: 9px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #2563eb; margin-bottom: 6px; }
.card { border: 1px solid #d8dee4; border-radius: 12px; background: #fff; overflow: hidden; }
`;

async function render(name, body) {
  const html = join(shots, `${name}.html`);
  writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 400 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(f(html), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(DOCS, `${name}.jpg`), type: "jpeg", quality: 86, fullPage: true });
  await ctx.close();
  console.log(`wrote docs/${name}.jpg`);
}

// hero.jpg: PDF, website and phone, with the portrait in front
await render("hero", `
<div style="position:relative;height:448px;background:linear-gradient(160deg,#eef2fb,#f6f8fa 60%,#eef1f8);overflow:hidden">
  <div class="shadow" style="position:absolute;left:22px;top:52px;width:250px;height:340px;overflow:hidden;border-radius:4px;transform:rotate(-4deg);background:#fff">
    <img src="${f(shot.pdf)}" style="width:100%;display:block">
  </div>
  <div class="browser shadow" style="position:absolute;left:175px;top:42px;width:504px">
    <div class="bar"><i></i><i></i><i></i></div>
    <img src="${f(shot["desktop-light"])}">
  </div>
  <div class="phone shadow" style="position:absolute;right:30px;top:64px;width:136px;transform:rotate(4deg)">
    <img src="${f(shot["mobile-dark"])}" style="height:262px;object-fit:cover;object-position:top">
  </div>
  <img src="${f(avatar)}" style="position:absolute;left:130px;top:286px;width:150px;filter:drop-shadow(0 10px 18px rgba(15,23,42,.28))">
</div>`);

// themes.jpg: light, dark and both on a phone
await render("themes", `
<div class="wrap">
  <h1>Looks right in light, dark and on your phone</h1>
  <p class="sub">The generated website follows the visitor's theme and is fully responsive.</p>
  <div style="display:flex;gap:14px;align-items:flex-start;margin-top:20px">
    <div style="flex:1.85"><div class="browser shadow"><div class="bar"><i></i><i></i><i></i></div><img src="${f(shot["desktop-light"])}"></div><p class="label">Light</p></div>
    <div style="flex:1.85"><div class="browser shadow"><div class="bar"><i></i><i></i><i></i></div><img src="${f(shot["desktop-dark"])}"></div><p class="label">Dark</p></div>
    <div style="flex:.82"><div class="phone shadow"><img src="${f(shot["mobile-light"])}"></div><p class="label">Mobile</p></div>
    <div style="flex:.82"><div class="phone shadow"><img src="${f(shot["mobile-dark"])}"></div><p class="label">Mobile, dark</p></div>
  </div>
</div>`);

// how-it-works.jpg: cv.yaml in, four outputs out
const code = `<span style="color:#7ee787">person</span>:
  <span style="color:#79c0ff">name</span>: Elena Everhart
  <span style="color:#79c0ff">headline</span>: Engineering Manager
<span style="color:#7ee787">summary</span>:
  - I lead platform and…
<span style="color:#7ee787">highlights</span>: …
<span style="color:#7ee787">engagements</span>: …
<span style="color:#7ee787">experience</span>:
  - <span style="color:#79c0ff">org</span>: Larkspur Logistics
    <span style="color:#79c0ff">roles</span>: …
<span style="color:#7ee787">website</span>:
  <span style="color:#79c0ff">sections</span>: [highlights, about, …]

<span style="color:#8b949e"># profiles/*.yaml pick, order and
# shorten it into CV variants</span>`;
const out = (img, title, text, pos = "top") => `
  <div class="card" style="display:flex;flex-direction:column">
    <div style="height:112px;overflow:hidden;background:#f6f8fa;border-bottom:1px solid #eaeef2">${img ? `<img src="${f(img)}" style="height:100%;object-fit:cover;object-position:${pos}">` : ""}</div>
    <div style="padding:9px 11px 11px"><b style="font-size:12px">${title}</b><p style="font-size:10px;color:#57606a;margin-top:2px">${text}</p></div>
  </div>`;
await render("how-it-works", `
<div class="wrap">
  <h1>One file in. Everything you need out.</h1>
  <p class="sub">Edit your content once, in plain YAML. Every output is generated from it, so nothing drifts apart.</p>
  <div style="display:grid;grid-template-columns:230px 120px 1fr;gap:10px;align-items:center;margin-top:20px">
    <div class="shadow" style="background:#0d1117;color:#e6edf3;border-radius:12px;padding:14px 16px;font:10.5px/1.6 ui-monospace,Menlo,monospace;white-space:pre">${'<span style="color:#8b949e">cv/private/cv.yaml</span>\n'}${code}</div>
    <div style="text-align:center">
      <div style="font-size:22px;color:#2563eb">→</div>
      <div style="display:inline-block;margin:6px 0;padding:7px 14px;border-radius:999px;background:#2563eb;color:#fff;font:600 12px ui-monospace,Menlo,monospace;box-shadow:0 8px 20px -8px #2563eb">pnpm cv</div>
      <div style="font-size:22px;color:#2563eb">→</div>
      <p style="font-size:9.5px;color:#57606a;margin-top:6px;line-height:1.4">🔒 Your data stays in<br><b>cv/private/</b>, which git ignores</p>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      ${out(shot["desktop-light"], "Personal website", "Light and dark, mobile ready")}
      ${out(shot.pdf, "ATS-friendly PDFs", "One per profile, with or without photo")}
      <div class="card" style="display:flex;flex-direction:column">
        <div style="height:112px;overflow:hidden;padding:12px 14px;font:9.5px/1.55 ui-monospace,Menlo,monospace;color:#1f2328;background:#fff;border-bottom:1px solid #eaeef2;white-space:pre"># Elena Everhart – Master CV
**Engineering Manager**
Bristol, United Kingdom

## Summary
I lead platform and product…
## Highlights
- **10+ yrs** building software</div>
        <div style="padding:9px 11px 11px"><b style="font-size:12px">Master CV</b><p style="font-size:10px;color:#57606a;margin-top:2px">Everything in one Markdown file</p></div>
      </div>
      <div class="card" style="display:flex;flex-direction:column">
        <div style="height:112px;display:grid;place-items:center;background:#eef1f5;border-bottom:1px solid #eaeef2"><img src="${f(avatar)}" style="height:100px;width:auto"></div>
        <div style="padding:9px 11px 11px"><b style="font-size:12px">Hair pop-out portrait</b><p style="font-size:10px;color:#57606a;margin-top:2px">Made from one ordinary photo</p></div>
      </div>
    </div>
  </div>
</div>`);

// hairpop-where.jpg: the portrait in the website hero (light and dark) and in the PDF header
await render("hairpop-where", `
<div class="wrap">
  <h1>Where it shows up</h1>
  <p class="sub">The same portrait, on the website header and on every PDF CV that has a photo.</p>
  <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:20px;margin-top:20px;align-items:start">
    <div>
      <p class="eyebrow">Website</p>
      <div class="card shadow"><img src="${f(shot["hero-light"])}"></div>
      <div class="card shadow" style="margin-top:12px;border-color:#30363d"><img src="${f(shot["hero-dark"])}"></div>
    </div>
    <div>
      <p class="eyebrow">PDF CV</p>
      <div class="card shadow" style="height:200px"><img src="${f(shot.pdf)}"></div>
      <p style="font-size:11px;color:#57606a;margin-top:10px;line-height:1.5">Transparent PNG in the header band. Text stays real and selectable, so applicant tracking systems can read it.</p>
    </div>
  </div>
</div>`);

// website.jpg: the parts of the home page, for the "The website" section
await render("website", `
<div class="wrap">
  <h1>A home page that sells your work</h1>
  <p class="sub">Key numbers, a short About, the companies you worked with, engagement cards and an experience list that opens on click.</p>
  <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:16px;margin-top:20px;align-items:start">
    <div class="browser shadow"><div class="bar"><i></i><i></i><i></i></div><img src="${f(shot["desktop-light"])}"></div>
    <div><div class="card shadow" style="padding:12px 14px 4px"><img src="${f(shot.experience)}"></div><p class="label" style="font-weight:400;color:#57606a">Experience grouped by company. Every role opens to show its details.</p></div>
  </div>
</div>`);

// hairpop-steps.jpg keeps steps 1 to 3; only the result on the right shows the current website and PDF.
const steps = join(DOCS, "hairpop-steps.jpg");
await render("hairpop-steps", `
<div style="position:relative;width:${WIDTH}px;height:420px;background:url(${f(steps)}) 0 0/${WIDTH}px 420px no-repeat">
  <div style="position:absolute;left:643px;top:82px;width:174px;height:187px;background:#fff;border:1px solid #d8dee4;border-radius:12px;padding:30px 7px 0">
    <p style="font-size:7px;letter-spacing:.06em;color:#57606a;margin-bottom:3px">WEBSITE</p>
    <div style="border:1px solid #d8dee4;border-radius:5px;overflow:hidden"><img src="${f(shot["hero-light"])}" style="width:100%;display:block"></div>
    <p style="font-size:7px;letter-spacing:.06em;color:#57606a;margin:9px 0 3px">PDF CV</p>
    <div style="border-radius:4px;overflow:hidden;height:34px"><img src="${f(shot.pdf)}" style="width:100%;display:block"></div>
  </div>
</div>`);

await browser.close();
server.close();
rmSync(shots, { recursive: true, force: true });
