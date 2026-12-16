import { test } from "node:test";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { decodeEmail, mailtoHref } from "../src/lib/email.ts";

const require = createRequire(import.meta.url);
const cvBuild = require("../scripts/build-cv.cjs");
const EXAMPLE = join(resolve(import.meta.dirname, ".."), "cv", "example");

test("the e-mail address is encoded and decodes back", () => {
  for (const address of ["elena.everhart@example.com", "a@b.co", "zoë.ő@example.com"]) {
    const code = cvBuild.encodeEmail(address);
    assert.notEqual(code, address);
    assert.equal(code.includes("@"), false);
    assert.equal(decodeEmail(code), address);
  }
  assert.equal(cvBuild.encodeEmail(""), "");
  assert.equal(decodeEmail(""), "");
});

test("mailtoHref adds an encoded subject", () => {
  const code = cvBuild.encodeEmail("elena.everhart@example.com");
  assert.equal(mailtoHref(code), "mailto:elena.everhart@example.com");
  assert.equal(mailtoHref(code, "CV request"), "mailto:elena.everhart@example.com?subject=CV%20request");
  assert.equal(mailtoHref(""), "");
});

test("the website data never holds the plain e-mail address", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const site = cvBuild.buildSiteData(data, { dir: EXAMPLE });
  assert.equal("email" in site.person, false);
  assert.equal(JSON.stringify(site).includes(data.person.email), false);
  assert.equal(decodeEmail(site.person.emailCode), data.person.email);
});
