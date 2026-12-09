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
