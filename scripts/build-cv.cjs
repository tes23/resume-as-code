#!/usr/bin/env node
/*
 * Builds the website data and the CV files from one folder of YAML.
 *
 * Source folder, first match wins:
 *   1. $CV_DIR             any folder with a cv.yaml
 *   2. cv/private/         your own data (gitignored)
 *   3. cv/example/         the fictional example that ships with the template
 *
 * Output:
 *   src/data/cv.generated.json     website data (gitignored, read by src/data/resume.tsx)
 *   public/_cv/                    copy of <source>/public/ (gitignored, images for the website)
 *   cv/dist/master-cv.md           full master CV in Markdown
 *   cv/dist/<prefix>[_photo].pdf   one per profile in <source>/profiles/, with and without photo
 *   cv/dist/html/*.html            the HTML the PDFs are printed from
 *
 * Usage:  pnpm cv                  build everything
 *         pnpm cv --site           only the website data and master-cv.md (no browser needed)
 *         pnpm cv --cv             only master-cv.md and the PDFs, the website data is left alone
 *         pnpm cv --only employee  only the PDFs of one profile (combine with --cv to skip the website data)
 */
const fs = require("fs");
const path = require("path");
const { generateOgImage } = require("./og-image.cjs");

const ROOT = path.resolve(__dirname, "..");
const FONTS = path.join(ROOT, "cv", "assets", "fonts");
const SITE_JSON = path.join(ROOT, "src", "data", "cv.generated.json");
const SITE_ASSETS = path.join(ROOT, "public", "_cv");
const SITE_ASSETS_URL = "/_cv";
const DIST = path.join(ROOT, "cv", "dist");

// ---------------------------------------------------------------- source

/** Finds the folder to build from. Returns { dir, source }. */
function resolveCvDir({ env = process.env, root = ROOT } = {}) {
  if (env.CV_DIR) {
    const dir = path.resolve(root, env.CV_DIR);
    if (!fs.existsSync(path.join(dir, "cv.yaml"))) throw new Error(`CV_DIR=${env.CV_DIR}: no cv.yaml in ${dir}`);
    return { dir, source: "CV_DIR" };
  }
  for (const source of ["private", "example"]) {
    const dir = path.join(root, "cv", source);
    if (fs.existsSync(path.join(dir, "cv.yaml"))) return { dir, source };
  }
  throw new Error("No cv.yaml found in cv/private/ or cv/example/, and CV_DIR is not set");
}

function loadYaml() {
  try {
    return require("yaml");
  } catch {
    console.error("Missing dependency. Run: pnpm install");
    process.exit(1);
  }
}

/** Reads cv.yaml and the profiles of a source folder. */
function loadCv(dir) {
  const YAML = loadYaml();
  const read = (p) => YAML.parse(fs.readFileSync(p, "utf8"));
  const data = read(path.join(dir, "cv.yaml"));
  const profilesDir = path.join(dir, "profiles");
  const profiles = fs.existsSync(profilesDir)
    ? fs.readdirSync(profilesDir).filter((f) => f.endsWith(".yaml")).sort().map((f) => read(path.join(profilesDir, f)))
    : [];
  return { data, profiles };
}

// ---------------------------------------------------------------- helpers

const list = (v) => (Array.isArray(v) ? v : []);
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = (s) => String(s ?? "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"); // Markdown links to text, for the PDFs
const rich = (s) => esc(plain(s)).replace(/\[\[(.*?)\]\]/g, '<span class="tech">$1</span>');
const range = (a, b) => `${a} – ${b ?? "present"}`;
const bare = (u) => String(u ?? "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * Website path for an image. "/x.png" means <source>/public/x.png and becomes "/_cv/x.png".
 * URLs and empty values are returned unchanged. A missing file is an error.
 */
function siteAsset(value, dir) {
  if (!value || typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return value ?? "";
  const file = path.join(dir, "public", value);
  if (!fs.existsSync(file)) throw new Error(`Image not found: ${value} (expected ${path.relative(ROOT, file)})`);
  return SITE_ASSETS_URL + value;
}

// ---------------------------------------------------------------- website data

/**
 * The e-mail address never appears as plain text in the website data, the HTML or the JavaScript.
 * It is stored XOR-ed and base64 encoded, and src/lib/email.ts puts it together when a visitor clicks.
 * This is obfuscation against address-harvesting robots, not encryption.
 */
const EMAIL_KEY = "resume-as-code";
function encodeEmail(address) {
  if (!address) return "";
  const bytes = Buffer.from(String(address), "utf8").map((b, i) => b ^ EMAIL_KEY.charCodeAt(i % EMAIL_KEY.length));
  return Buffer.from(bytes).toString("base64");
}

/**
 * `summary` paragraphs are plain strings, or `{ text, site: false }` / `{ text, cv: false }` to keep a paragraph
 * off the website or out of the PDFs. The master CV always has every paragraph.
 */
const paragraphText = (p) => (typeof p === "string" ? p : String(p.text ?? ""));
const summaryFor = (data, target) =>
  list(data.summary).filter((p) => typeof p === "string" || p[target] !== false).map(paragraphText);

/** "Java/Spring Boot, CI/CD (GitLab, Jenkins), Redis." -> ["Java/Spring Boot", "CI/CD (GitLab, Jenkins)", "Redis"] */
function splitList(text) {
  if (!text) return [];
  const items = [];
  let depth = 0, current = "";
  for (const ch of String(text).trim().replace(/\.$/, "")) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { items.push(current); current = ""; } else current += ch;
  }
  items.push(current);
  return items.map((i) => i.trim()).filter(Boolean);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "Feb 2025" or "2020" as a comparable number. A bare year counts as January, or as December for an end date. */
function monthIndex(text, isEnd = false) {
  const m = String(text ?? "").match(/(?:([a-z]{3})[a-z]*\.?\s+)?(\d{4})/i);
  if (!m) return isEnd ? -Infinity : Infinity;
  const month = m[1] ? MONTHS.indexOf(m[1].toLowerCase()) : isEnd ? 11 : 0;
  return Number(m[2]) * 12 + Math.max(0, month);
}

/** Home page sections in their default order. `website.sections` in cv.yaml can pick and reorder them. */
const SITE_SECTIONS = ["highlights", "about", "worked_with", "engagements", "experience", "skills", "education", "projects", "photos", "hackathons", "contact"];

/** The data the website needs. Only what the site shows: no phone number, no CV-only fields. */
function buildSiteData(data, { dir }) {
  const P = data.person ?? {};
  const asset = (v) => siteAsset(v, dir);
  const W = data.website ?? {};
  // `website.logos: false` hides every logo on the website (experience, education, the logo strip).
  // The experience and education lists then show the initials of the name instead.
  const logo = (v) => (W.logos === false ? "" : asset(v ?? ""));
  // Experience grouped by the company the website shows (`site.company`, else `org`): neighbouring roles
  // of the same company form one block. A block that holds every role of one employer uses the employer's
  // dates, otherwise the dates span its roles.
  const blocks = [];
  for (const g of list(data.experience)) {
    for (const r of list(g.roles)) {
      const s = r.site || {};
      const company = s.company ?? g.org;
      let block = blocks.at(-1);
      if (!block || block.company !== company) {
        block = { company, href: s.href ?? g.href ?? "", logo: logo(s.logo ?? g.logo), roles: [], employers: new Set() };
        blocks.push(block);
      }
      block.employers.add(g);
      block.roles.push({
        id: String(r.id ?? r.title),
        title: r.title,
        start: r.start != null ? String(r.start) : "",
        end: r.end != null ? String(r.end) : null,
        bullets: list(r.bullets),
        tech: splitList(r.tech),
      });
    }
  }
  const experience = blocks.map(({ employers, ...b }) => {
    const [g] = employers;
    const whole = employers.size === 1 && list(g.roles).length === b.roles.length && g.start != null;
    if (whole) return { ...b, start: String(g.start), end: g.end != null ? String(g.end) : null };
    const first = b.roles.reduce((a, r) => (monthIndex(r.start) < monthIndex(a.start) ? r : a));
    const ongoing = b.roles.some((r) => r.end == null);
    const last = b.roles.reduce((a, r) => (monthIndex(r.end, true) > monthIndex(a.end, true) ? r : a));
    return { ...b, start: first.start, end: ongoing ? null : last.end };
  });
  const education = [
    ...list(data.education).map((e) => ({
      school: e.school, href: e.href ?? "", degree: e.degree, logoUrl: logo(e.logo), start: String(e.start), end: String(e.end),
    })),
    ...list(data.certifications).map((c) => ({
      school: c.issuer, href: c.href ?? "", degree: c.name, logoUrl: logo(c.logo),
      start: String(c.date).slice(-4), end: String(c.date).slice(-4),
    })),
  ];
  const allSkills = list(data.skills);
  const chipLabels = list(W.skill_chips).map(String);
  for (const label of chipLabels) {
    if (!allSkills.some((sk) => sk.label === label)) throw new Error(`website.skill_chips: no skills group with the label ${label}`);
  }
  const hackathons = W.hackathons ?? {};
  const photos = W.photos ?? {};
  // The website works like one more profile: `website.sections` picks and orders the sections,
  // `website.engagements` picks and orders the engagement cards. Without them, the defaults below apply.
  const sections = W.sections == null ? SITE_SECTIONS : list(W.sections).map(String);
  for (const s of sections) {
    if (!SITE_SECTIONS.includes(s)) throw new Error(`website.sections: unknown section ${s} (known: ${SITE_SECTIONS.join(", ")})`);
  }
  // Website cards for the "Selected engagements" block. A card needs `site.stat`. Without `website.engagements`,
  // every engagement with `site.stat` is shown in cv.yaml order, except `selected: false`.
  // A listed id is shown even with `selected: false`, the same as in a profile.
  const allEngagements = list(data.engagements);
  const chosen = W.engagements == null
    ? allEngagements.filter((e) => e.selected !== false && e.site && e.site.stat)
    : list(W.engagements).map((id) => {
      const e = allEngagements.find((x) => x.id === id);
      if (!e) throw new Error(`website.engagements: unknown engagement id ${id}`);
      if (!e.site || !e.site.stat) throw new Error(`website.engagements: ${id} has no site.stat, so it cannot be a card`);
      return e;
    });
  // "Worked with" logo strip. Without `website.worked_with`, the companies of `experience` with their logos,
  // each once, with the name next to the logo.
  const companies = [];
  for (const g of list(data.experience)) {
    for (const r of list(g.roles)) {
      const name = (r.site && r.site.company) || g.org;
      if (name && !companies.some((c) => c.name === name)) companies.push({ name, logo: (r.site && r.site.logo) || g.logo || "", show_name: true });
    }
  }
  const workedWith = (W.worked_with == null ? companies : list(W.worked_with)).map((w) => {
    if (!w || !w.name) throw new Error("website.worked_with: every item needs a name");
    return {
      name: String(w.name),
      logo: logo(w.logo),
      logoDark: logo(w.logo_dark),
      showName: w.show_name === true || !w.logo || W.logos === false,
      scale: w.scale != null ? Number(w.scale) : 1,
    };
  });
  const engagements = chosen.map((e) => {
    const [name, ...org] = String(e.title).split(", ");
    return {
      id: e.id,
      name: e.site.name ?? name,
      org: e.site.org ?? org.join(", "),
      period: e.period ?? "",
      text: e.text ?? "",
      stat: String(e.site.stat),
      statLabel: e.site.stat_label ?? "",
      from: e.site.from != null ? String(e.site.from) : "",
      to: e.site.to != null ? String(e.site.to) : "",
    };
  });
  return {
    person: {
      name: P.name,
      headline: P.headline ?? "",
      location: P.location ?? "",
      emailCode: encodeEmail(P.email),
      availability: P.availability ?? "",
      linkedin: P.linkedin ?? "",
      siteUrl: P.site_url ?? "",
      heroText: P.hero_text ?? "",
      contactText: P.contact_text ?? "",
      avatar: asset(P.avatar ?? ""),
      avatarStyle: P.avatar_style === "cutout" ? "cutout" : "circle",
      ogImage: asset(P.og_image ?? ""), // empty: main() draws a card, or the page falls back to /og_image.png
    },
    summary: summaryFor(data, "site"),
    highlights: list(data.highlights).map((h) => ({ stat: String(h.stat ?? ""), label: h.label ?? "" })),
    engagements,
    experience,
    education,
    skillBadges: list(data.skill_badges),
    // `website.skill_chips` names `skills` groups to show as chips (their `text` split at commas);
    // the other groups stay lines of text.
    skillChips: chipLabels.map((label) => ({ label, items: splitList(allSkills.find((sk) => sk.label === label).text) })),
    skillGroups: allSkills.filter((sk) => !chipLabels.includes(sk.label)).map((sk) => [sk.label, sk.text]),
    languages: list(data.languages).map((l) => `${l.name} (${l.level})`).join(", "),
    website: {
      blog: W.blog === true,
      sections,
      workedWith,
      footer: W.footer ?? "",
      social: list(W.social).map((s) => ({ name: s.name, url: s.url, navbar: s.navbar !== false })),
      projects: list(W.projects).map((p) => ({
        title: p.title,
        href: p.href ?? "",
        dates: p.dates ?? "",
        active: p.active !== false,
        description: p.description ?? "",
        technologies: list(p.technologies),
        links: list(p.links).map((l) => ({ type: l.type, href: l.href })),
        image: asset(p.image ?? ""),
        video: asset(p.video ?? ""),
      })),
      hackathons: {
        heading: hackathons.heading ?? "",
        text: hackathons.text ?? "",
        items: list(hackathons.items).map((h) => ({
          title: h.title,
          dates: h.dates ?? "",
          location: h.location ?? "",
          description: h.description ?? "",
          image: asset(h.image ?? ""),
          win: h.win ?? "",
          links: list(h.links).map((l) => ({ title: l.title, href: l.href })),
        })),
      },
      photos: {
        heading: photos.heading ?? "",
        items: list(photos.items).map((p) => ({ src: asset(p.src), alt: p.alt ?? "" })),
      },
    },
  };
}

/** Replaces public/_cv/ with a copy of <source>/public/. */
function copySiteAssets(dir, dest = SITE_ASSETS) {
  fs.rmSync(dest, { recursive: true, force: true });
  const src = path.join(dir, "public");
  if (fs.existsSync(src)) fs.cpSync(src, dest, { recursive: true, filter: (p) => path.basename(p) !== ".DS_Store" });
}

// ---------------------------------------------------------------- master markdown

function buildMasterMarkdown(data) {
  const P = data.person ?? {};
  const L = [];
  L.push(`# ${P.name} – Master CV`, "");
  L.push([P.headline && `**${P.headline}**`, P.tagline].filter(Boolean).join(" | "), "");
  const where = [P.location, P.availability].filter(Boolean).join(" · ");
  if (where) L.push(where, "");
  const contact = [P.email && `E-mail: ${P.email}`, P.phone && `Phone: ${P.phone}`, P.linkedin && `[${bare(P.linkedin)}](${P.linkedin})`].filter(Boolean);
  if (contact.length) L.push(contact.join(" · "), "");
  L.push("## Summary", "", list(data.summary).map(paragraphText).join("\n\n"), "");
  if (list(data.highlights).length) {
    L.push("## Highlights", "");
    for (const h of data.highlights) L.push(`- **${h.stat}** ${h.label ?? ""}`.trimEnd());
    L.push("");
  }
  if (list(data.engagements).length) {
    L.push("## Selected engagements", "");
    for (const e of data.engagements) L.push(`- **${e.title} (${e.period}):** ${e.text}`);
    L.push("");
  }
  L.push("## Experience", "");
  for (const g of list(data.experience)) {
    L.push(`### ${g.org}, ${g.location} | ${g.period_text}`, "");
    if (g.full_note || g.note) L.push(g.full_note || g.note, "");
    for (const r of list(g.roles)) {
      L.push(`#### ${r.title} | ${range(r.start, r.end)}`, "");
      for (const b of list(r.bullets)) L.push(`- ${b}`);
      if (r.tech) L.push(`- *Tech:* ${r.tech}`);
      L.push("");
    }
  }
  if (list(data.skills).length) {
    L.push("## Skills", "");
    for (const s of data.skills) L.push(`- **${s.label}:** ${s.text}`);
    L.push("");
  }
  // Optional free section, for example side projects: { heading, items: [{ title, text }], todo }
  if (data.ai_projects) {
    const x = data.ai_projects;
    L.push(`## ${x.heading}`, "");
    if (list(x.items).length) for (const i of x.items) L.push(`- **${i.title}:** ${i.text}`);
    else if (x.todo) L.push(`[To be added: ${x.todo}]`);
    L.push("");
  }
  L.push("## Education, certifications, languages", "");
  for (const e of list(data.education)) L.push(`- **Education:** ${e.degree}, ${e.school}, ${e.start}–${e.end}`);
  if (list(data.certifications).length) L.push(`- **Certifications:** ${data.certifications.map((c) => `${c.name}, ${c.date}`).join(" · ")}`);
  if (list(data.languages).length) L.push(`- **Languages:** ${data.languages.map((l) => `${l.name} (${l.level})`).join(" · ")}`);
  if (data.interests) L.push(`- **Interests:** ${data.interests}`);
  L.push("");
  return L.join("\n");
}

// ---------------------------------------------------------------- CV html

const b64 = (p) => fs.readFileSync(p).toString("base64");

function cvHtml(data, profile, { photo = false, fontPt = 9.1, dir, fontsDir = FONTS } = {}) {
  const P = data.person ?? {};
  const fontCss = ["Regular:400", "SemiBold:600", "Bold:700"].map((x) => {
    const [n, w] = x.split(":");
    return `@font-face{font-family:'Inter';font-weight:${w};src:url(data:font/woff2;base64,${b64(path.join(fontsDir, `Inter-${n}.woff2`))}) format('woff2')}`;
  }).join("\n");
  let photoTag = "";
  if (photo) {
    const photoFile = path.join(dir, "assets", "photo-cutout.png");
    if (!fs.existsSync(photoFile)) throw new Error(`profile ${profile.id}: photo requested but ${path.relative(ROOT, photoFile)} is missing`);
    photoTag = `<div class="ph"><img alt="${esc(P.name)}" src="data:image/png;base64,${b64(photoFile)}"></div>`;
  }
  const hidden = new Set(profile.hide_roles || []);
  const summary = profile.summary ? profile.summary.replace(/\s+/g, " ").trim() : summaryFor(data, "cv").join(" ");
  const parts = {};
  parts.summary = `<h2>Summary</h2><p>${rich(summary)}</p>`;
  const engIds = profile.engagements || list(data.engagements).map((e) => e.id);
  parts.engagements = `<h2>Selected engagements</h2><div class="eng">` + engIds.map((id) => {
    const e = list(data.engagements).find((x) => x.id === id);
    if (!e) throw new Error(`profile ${profile.id}: unknown engagement id ${id}`);
    return `<p><b class="l">${rich(e.title)} (${esc(e.period)}).</b> ${rich(e.cv_text || e.text)}</p>`;
  }).join("") + `</div>`;
  parts.experience = `<h2>Experience</h2>` + list(data.experience).map((g) => {
    const roles = list(g.roles).filter((r) => r.cv !== false && !hidden.has(r.id));
    if (!roles.length) return "";
    const q = g.qualifier ? ` (${esc(g.qualifier)})` : "";
    let h = `<div class="co"><span>${esc(g.org)}, ${esc(g.location)}${q}</span><span class="d">${esc(g.period_text)}</span></div>`;
    if (g.note) h += `<div class="sub">${rich(g.note)}</div>`;
    for (const r of roles) {
      const items = list(r.cv_bullets || r.bullets).map((b, i, a) => {
        let t = rich(b);
        if (!r.cv_bullets && r.tech && i === a.length - 1) t += ` <span class="tech">Tech: ${esc(r.tech)}</span>`;
        return `<li>${t}</li>`;
      }).join("");
      const showDate = !(g.roles.length === 1 && range(r.start, r.end) === g.period_text);
      h += `<div class="job"><span>${rich(r.title)}</span>${showDate ? `<span class="d">${esc(range(r.start, r.end))}</span>` : ""}</div><ul>${items}</ul>`;
    }
    return h;
  }).join("");
  parts.skills = `<h2>Skills</h2>` + list(data.skills).filter((s) => s.cv !== false)
    .map((s) => `<p><b class="l">${esc(s.label)}:</b> ${esc(s.cv_text || s.text)}</p>`).join("");
  const certs = list(data.certifications);
  parts.education = `<h2>Education &amp; certifications</h2>` +
    list(data.education).map((e) => `<p>${esc(e.cv_degree || e.degree)}, ${esc(e.school)}, ${esc(e.start)}–${esc(e.end)}</p>`).join("") +
    (certs.length ? `<p>${certs.map((c) => `${esc(c.name)}, ${esc(String(c.date).slice(-4))}`).join(" · ")}</p>` : "");
  parts.languages = `<h2>Languages</h2><p>${list(data.languages).map((l) => `${esc(l.name)} (${esc(l.cv_level || l.level)})`).join(" · ")}</p>`;
  const body = list(profile.sections).map((s) => {
    if (!parts[s]) throw new Error(`profile ${profile.id}: unknown section ${s}`);
    return parts[s];
  }).join("\n");
  const contact = [P.location, P.email, P.phone, P.linkedin && bare(P.linkedin)].filter(Boolean).map(esc).join("<br>");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(P.name)} – CV</title><style>
${fontCss}
@page{size:A4;margin:0}*{box-sizing:border-box}:root{--a:#1d4ed8}
body{margin:0;font-family:'Inter',sans-serif;font-size:${fontPt}pt;line-height:1.38;color:#1c1c1e}
header{background:var(--a);color:#fff;padding:${photo ? 24 : 22}px 42px ${photo ? 14 : 18}px;display:flex;align-items:center;gap:20px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
header h1{margin:0;font-size:25pt;line-height:1.1;font-weight:700}.role{font-size:12pt;font-weight:600;color:#cfe0ff;margin-top:3px}.tag{font-size:9pt;color:#dbe7ff;margin-top:2px}
.nm{flex:1}.contact{font-size:8.8pt;color:#e6eeff;text-align:right;line-height:1.55}
.ph{position:relative;width:90px;height:90px;flex:none}.ph img{position:absolute;left:0;top:-14px;width:90px;height:104px;display:block}
main{padding:12px 42px 0}
h2{margin:13px 0 5px;font-size:8.6pt;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--a);border-bottom:1px solid #dbe3f5;padding-bottom:2px;break-after:avoid}
main>h2:first-child{margin-top:0}p{margin:0 0 4px}.eng p{margin:0 0 3px}
.co{font-weight:700;font-size:10.3pt;margin-top:8px;display:flex;justify-content:space-between;gap:12px;break-after:avoid}.co .d,.job .d{font-weight:400;font-size:9pt;color:#555;white-space:nowrap}
.sub{font-size:8.8pt;color:#555;margin:0 0 3px}.job{display:flex;justify-content:space-between;gap:12px;font-weight:600;margin-top:6px;break-after:avoid}
ul{margin:2px 0 3px;padding-left:15px}li{margin:0 0 1.5px;break-inside:avoid}.tech{color:#555}b.l{font-weight:600}
</style></head><body>
<header>${photoTag}<div class="nm"><h1>${esc(P.name)}</h1><div class="role">${esc(profile.headline || P.headline)}</div><div class="tag">${esc(profile.tagline || P.tagline)}</div></div>
<div class="contact">${contact}</div></header>
<main>${body}</main></body></html>`;
}

// ---------------------------------------------------------------- pdf

const countPdfPages = (pdf) => (Buffer.from(pdf).toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;

async function buildPdfs({ data, profiles, dir, only = null, outDir = DIST }) {
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch {
    console.error("Missing dependency. Run: pnpm install && pnpm exec playwright install --with-deps chromium");
    process.exit(1);
  }
  fs.mkdirSync(path.join(outDir, "html"), { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  for (const profile of profiles) {
    if (only && profile.id !== only) continue;
    for (const photo of profile.photo ?? [false]) {
      const name = profile.file_prefix + (photo ? "_photo" : "");
      const htmlPath = path.join(outDir, "html", name + ".html");
      const maxPages = profile.max_pages || 2;
      let pdf, pages, used;
      // Try the normal size first, then shrink the base font slightly until it fits max_pages.
      for (const pt of [9.1, 9.0, 8.9, 8.8]) {
        fs.writeFileSync(htmlPath, cvHtml(data, profile, { photo, fontPt: pt, dir }));
        const page = await browser.newPage();
        await page.goto("file://" + htmlPath);
        await page.evaluate(() => document.fonts.ready);
        pdf = await page.pdf({ format: "A4", printBackground: true, margin: { top: "0", bottom: "14mm", left: "0", right: "0" } });
        await page.close();
        pages = countPdfPages(pdf);
        used = pt;
        if (pages <= maxPages) break;
      }
      fs.writeFileSync(path.join(outDir, name + ".pdf"), pdf);
      const over = pages > maxPages;
      if (over) failed = true;
      console.log(`${over ? "TOO LONG" : "ok      "} ${path.relative(ROOT, path.join(outDir, name + ".pdf"))}  (${pages} pages, ${used}pt)`);
    }
  }
  await browser.close();
  if (failed) {
    console.error("\nSome CVs exceed max_pages: shorten cv_bullets/cv_text in cv.yaml or hide roles in the profile.");
    process.exitCode = 2;
  }
}

// ---------------------------------------------------------------- main

/**
 * Reads the command line.
 *   --site          website data and master CV, no PDFs
 *   --cv            master CV and PDFs, no website data
 *   --only <id>     only the PDFs of one profile
 */
function parseArgs(args) {
  const siteOnly = args.includes("--site");
  const cvOnly = args.includes("--cv");
  if (siteOnly && cvOnly) throw new Error("--site and --cv cannot be combined: --site skips the PDFs, --cv skips the website data");
  let only = null;
  const i = args.indexOf("--only");
  if (i >= 0) {
    only = args[i + 1];
    if (!only || only.startsWith("--")) throw new Error("--only needs a profile id, for example: --only employee");
  }
  return { siteOnly, cvOnly, only };
}

async function main(args) {
  const { siteOnly, cvOnly, only } = parseArgs(args);
  const { dir, source } = resolveCvDir();
  console.log(`cv: building from ${path.relative(ROOT, dir) || dir} (${source})`);
  const { data, profiles } = loadCv(dir);

  if (!cvOnly) {
    const site = buildSiteData(data, { dir });
    copySiteAssets(dir);
    // Without person.og_image the link-preview card is drawn from the person data (needs Chromium).
    if (!site.person.ogImage && (await generateOgImage({ person: data.person, dir, out: path.join(SITE_ASSETS, "og-card.png") }))) {
      site.person.ogImage = `${SITE_ASSETS_URL}/og-card.png`;
    }
    fs.mkdirSync(path.dirname(SITE_JSON), { recursive: true });
    fs.writeFileSync(SITE_JSON, JSON.stringify(site, null, 2) + "\n");
    console.log("wrote src/data/cv.generated.json and public/_cv/");
  }

  fs.mkdirSync(DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, "master-cv.md"), buildMasterMarkdown(data));
  console.log("wrote cv/dist/master-cv.md");

  if (!siteOnly) await buildPdfs({ data, profiles, dir, only });
}

module.exports = {
  parseArgs, resolveCvDir, loadCv, siteAsset, encodeEmail, splitList, monthIndex, buildSiteData, copySiteAssets, buildMasterMarkdown, cvHtml, countPdfPages, buildPdfs, main,
};

if (require.main === module) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(`cv: ${e.message}`);
    process.exit(1);
  });
}
