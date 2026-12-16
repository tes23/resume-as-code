import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const cvBuild = require("../scripts/build-cv.cjs");

const ROOT = resolve(import.meta.dirname, "..");
const EXAMPLE = join(ROOT, "cv", "example");

function tempRoot(folders: string[]) {
  const root = mkdtempSync(join(tmpdir(), "cv-test-"));
  for (const f of folders) {
    mkdirSync(join(root, f), { recursive: true });
    writeFileSync(join(root, f, "cv.yaml"), "person:\n  name: Test\n");
  }
  return root;
}

test("parseArgs reads --site, --cv and --only", () => {
  assert.deepEqual(cvBuild.parseArgs([]), { siteOnly: false, cvOnly: false, only: null });
  assert.deepEqual(cvBuild.parseArgs(["--site"]), { siteOnly: true, cvOnly: false, only: null });
  assert.deepEqual(cvBuild.parseArgs(["--cv"]), { siteOnly: false, cvOnly: true, only: null });
  assert.deepEqual(cvBuild.parseArgs(["--cv", "--only", "employee"]), { siteOnly: false, cvOnly: true, only: "employee" });
});

test("parseArgs rejects --site with --cv and a missing --only value", () => {
  assert.throws(() => cvBuild.parseArgs(["--site", "--cv"]), /cannot be combined/);
  assert.throws(() => cvBuild.parseArgs(["--only"]), /needs a profile id/);
  assert.throws(() => cvBuild.parseArgs(["--only", "--cv"]), /needs a profile id/);
});

test("resolveCvDir prefers CV_DIR, then cv/private, then cv/example", () => {
  const root = tempRoot(["cv/private", "cv/example", "elsewhere"]);
  try {
    assert.equal(cvBuild.resolveCvDir({ root, env: { CV_DIR: "elsewhere" } }).source, "CV_DIR");
    assert.equal(cvBuild.resolveCvDir({ root, env: {} }).source, "private");
    rmSync(join(root, "cv", "private"), { recursive: true });
    assert.equal(cvBuild.resolveCvDir({ root, env: {} }).source, "example");
    rmSync(join(root, "cv", "example"), { recursive: true });
    assert.throws(() => cvBuild.resolveCvDir({ root, env: {} }), /No cv.yaml/);
    assert.throws(() => cvBuild.resolveCvDir({ root, env: { CV_DIR: "missing" } }), /no cv.yaml/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the example builds website data without the phone number", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const site = cvBuild.buildSiteData(data, { dir: EXAMPLE });
  assert.equal(site.person.name, "Elena Everhart");
  assert.equal("phone" in site.person, false);
  assert.equal(JSON.stringify(site).includes(data.person.phone), false);
  const roles = data.experience.flatMap((g: { roles: unknown[] }) => g.roles).length;
  assert.equal(site.work.length, roles);
  assert.ok(site.work.every((w: { description: string[] }) => w.description.at(-1)?.startsWith("Tech: ")));
  assert.equal(site.website.blog, true);
  assert.equal(site.website.photos.items.length, 9);
});

test("image paths point to public/_cv/ and must exist", () => {
  assert.equal(cvBuild.siteAsset("/avatar.webp", EXAMPLE), "/_cv/avatar.webp");
  assert.equal(cvBuild.siteAsset("https://example.com/a.png", EXAMPLE), "https://example.com/a.png");
  assert.equal(cvBuild.siteAsset("", EXAMPLE), "");
  assert.throws(() => cvBuild.siteAsset("/missing.png", EXAMPLE), /Image not found/);
});

test("the master CV has every section and no semicolon separators", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const md = cvBuild.buildMasterMarkdown(data);
  for (const heading of ["## Summary", "## Selected engagements", "## Experience", "## Skills", "## Education, certifications, languages"]) {
    assert.ok(md.includes(heading), heading);
  }
  assert.equal(/; /.test(md), false);
});

test("CV HTML follows the profile and turns Markdown links into text", () => {
  const { data, profiles } = cvBuild.loadCv(EXAMPLE);
  const consultant = profiles.find((p: { id: string }) => p.id === "consultant");
  const employee = profiles.find((p: { id: string }) => p.id === "employee");
  const html = cvBuild.cvHtml(data, consultant, { dir: EXAMPLE });
  assert.equal(html.includes("Fernhill Software"), false, "hidden role and its employer are left out");
  assert.ok(html.includes("Technical Delivery Lead"));
  const withLinks = cvBuild.cvHtml(data, employee, { dir: EXAMPLE, photo: true });
  assert.equal(withLinks.includes("]("), false);
  assert.ok(withLinks.includes("data:image/png;base64,"));
  assert.throws(() => cvBuild.cvHtml(data, { ...employee, sections: ["nope"] }, { dir: EXAMPLE }), /unknown section/);
  assert.throws(() => cvBuild.cvHtml(data, { ...employee, engagements: ["nope"] }, { dir: EXAMPLE }), /unknown engagement/);
});

test("countPdfPages counts page objects", () => {
  const fake = Buffer.from("<< /Type /Pages /Count 2 >> << /Type /Page >> << /Type /Page\n>>", "latin1");
  assert.equal(cvBuild.countPdfPages(fake), 2);
});

test("website.sections picks and orders the home page sections", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const site = cvBuild.buildSiteData(data, { dir: EXAMPLE });
  assert.deepEqual(site.website.sections.slice(0, 4), ["highlights", "about", "worked_with", "engagements"]);
  const defaults = { ...data, website: { ...data.website, sections: undefined } };
  assert.deepEqual(cvBuild.buildSiteData(defaults, { dir: EXAMPLE }).website.sections.slice(0, 3), ["highlights", "about", "worked_with"]);
  const custom = { ...data, website: { ...data.website, sections: ["experience", "about", "contact"] } };
  assert.deepEqual(cvBuild.buildSiteData(custom, { dir: EXAMPLE }).website.sections, ["experience", "about", "contact"]);
  const wrong = { ...data, website: { ...data.website, sections: ["about", "work"] } };
  assert.throws(() => cvBuild.buildSiteData(wrong, { dir: EXAMPLE }), /unknown section work/);
});

test("website.engagements picks and orders the engagement cards", () => {
  const example = cvBuild.loadCv(EXAMPLE).data;
  const data = { ...example, website: { ...example.website, engagements: undefined } };
  const ids = (d: unknown) => cvBuild.buildSiteData(d, { dir: EXAMPLE }).engagements.map((e: { id: string }) => e.id);
  const withSite = data.engagements.filter((e: { site?: { stat?: string } }) => e.site?.stat).map((e: { id: string }) => e.id);
  assert.deepEqual(ids(data), withSite);
  const order = [...withSite].reverse().slice(0, 2);
  assert.deepEqual(ids({ ...data, website: { ...data.website, engagements: order } }), order);
  const hidden = data.engagements.map((e: { id: string }) => (e.id === order[0] ? { ...e, selected: false } : e));
  assert.deepEqual(ids({ ...data, engagements: hidden, website: { ...data.website, engagements: order } }), order);
  assert.equal(ids({ ...data, engagements: hidden }).includes(order[0]), false);
  assert.throws(() => ids({ ...data, website: { ...data.website, engagements: ["nope"] } }), /unknown engagement id nope/);
  const noStat = data.engagements.map((e: { id: string }) => (e.id === order[0] ? { ...e, site: undefined } : e));
  assert.throws(() => ids({ ...data, engagements: noStat, website: { ...data.website, engagements: order } }), /has no site.stat/);
});

test("summary paragraphs can stay off the website or out of the PDFs", () => {
  const { data, profiles } = cvBuild.loadCv(EXAMPLE);
  const summary = [
    "Shown everywhere.",
    { text: "Numbers the strip shows.", site: false },
    { text: "Website only.", cv: false },
  ];
  const d = { ...data, summary };
  assert.deepEqual(cvBuild.buildSiteData(d, { dir: EXAMPLE }).summary, ["Shown everywhere.", "Website only."]);
  const employee = profiles.find((p: { id: string }) => p.id === "employee");
  const html = cvBuild.cvHtml(d, { ...employee, summary: undefined }, { dir: EXAMPLE });
  assert.ok(html.includes("Shown everywhere. Numbers the strip shows."));
  assert.equal(html.includes("Website only."), false);
  const md = cvBuild.buildMasterMarkdown(d);
  for (const text of ["Shown everywhere.", "Numbers the strip shows.", "Website only."]) assert.ok(md.includes(text));
});

test("highlights go to the website and the master CV", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const site = cvBuild.buildSiteData(data, { dir: EXAMPLE });
  assert.equal(site.highlights.length, data.highlights.length);
  assert.ok(site.highlights.every((h: { stat: string; label: string }) => h.stat && h.label));
  const md = cvBuild.buildMasterMarkdown(data);
  assert.ok(md.includes("## Highlights"));
  assert.ok(md.includes(`**${data.highlights[0].stat}**`));
  assert.deepEqual(cvBuild.buildSiteData({ person: { name: "T" } }, { dir: EXAMPLE }).highlights, []);
});

test("worked_with lists the logo strip, or falls back to the experience companies", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const derived = cvBuild.buildSiteData(data, { dir: EXAMPLE }).website.workedWith;
  assert.deepEqual(derived.map((w: { name: string }) => w.name), ["Larkspur Logistics", "Quayside Payments", "Fernhill Software"]);
  assert.ok(derived.every((w: { logo: string; showName: boolean }) => w.logo.startsWith("/_cv/") && w.showName));
  const listed = { ...data, website: { ...data.website, worked_with: [
    { name: "Larkspur", logo: "/logos/larkspur.svg", scale: 1.2 },
    { name: "Text only" },
  ] } };
  const [a, b] = cvBuild.buildSiteData(listed, { dir: EXAMPLE }).website.workedWith;
  assert.deepEqual(a, { name: "Larkspur", logo: "/_cv/logos/larkspur.svg", logoDark: "", showName: false, scale: 1.2 });
  assert.equal(b.showName, true);
  const noName = { ...data, website: { ...data.website, worked_with: [{ logo: "/logos/larkspur.svg" }] } };
  assert.throws(() => cvBuild.buildSiteData(noName, { dir: EXAMPLE }), /needs a name/);
});
