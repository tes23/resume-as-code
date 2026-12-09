import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const og = require("../scripts/og-image.cjs");
const cvBuild = require("../scripts/build-cv.cjs");
const EXAMPLE = join(resolve(import.meta.dirname, ".."), "cv", "example");

test("hostOf strips the protocol and trailing slashes", () => {
  assert.equal(og.hostOf("https://example.com/"), "example.com");
  assert.equal(og.hostOf("http://a.example.com/me"), "a.example.com/me");
  assert.equal(og.hostOf(undefined), "");
});

test("the card shows name, headline and address, and escapes the text", () => {
  const html = og.ogCardHtml({ name: "Ann <b>& Co", headline: "Lead", siteUrl: "https://ann.example.com/" });
  assert.match(html, /Ann &lt;b&gt;&amp; Co/);
  assert.match(html, />Lead</);
  assert.match(html, />ann\.example\.com</);
  assert.doesNotMatch(html, /<b>/);
});

test("the card has no photo or address block without them", () => {
  const html = og.ogCardHtml({ name: "Ann" });
  assert.doesNotMatch(html, /<img/);
  assert.doesNotMatch(html, /class="url"/);
  assert.doesNotMatch(html, /class="head"/);
});

test("the photo style follows avatar_style", () => {
  const uri = "data:image/png;base64,AAAA";
  assert.match(og.ogCardHtml({ name: "A", avatarUri: uri, avatarStyle: "cutout" }), /<img class="cutout"/);
  assert.match(og.ogCardHtml({ name: "A", avatarUri: uri, avatarStyle: "circle" }), /<img class="circle"/);
});

test("avatarFile finds the photo in the public folder of the source", () => {
  assert.ok(og.avatarFile({ avatar: "/avatar.webp" }, EXAMPLE));
  assert.equal(og.avatarFile({ avatar: "/missing.webp" }, EXAMPLE), null);
  assert.equal(og.avatarFile({}, EXAMPLE), null);
});

test("person.og_image is used as it is, otherwise the site data leaves it empty", () => {
  const custom = cvBuild.buildSiteData({ person: { name: "T", og_image: "/avatar.webp" } }, { dir: EXAMPLE });
  assert.equal(custom.person.ogImage, "/_cv/avatar.webp");
  const none = cvBuild.buildSiteData({ person: { name: "T" } }, { dir: EXAMPLE });
  assert.equal(none.person.ogImage, "");
});
