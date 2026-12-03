import { test } from "node:test";
import assert from "node:assert/strict";
import { toAbsolute, withBase } from "../src/lib/url.ts";

test("withBase prefixes root-relative paths with the base", () => {
  assert.equal(withBase("/blog", "/resume-as-code"), "/resume-as-code/blog");
  assert.equal(withBase("/blog", "/resume-as-code/"), "/resume-as-code/blog");
  assert.equal(withBase("/", "/resume-as-code"), "/resume-as-code/");
  assert.equal(withBase("/#work", "/resume-as-code"), "/resume-as-code/#work");
  assert.equal(withBase("/blog?page=2", "/resume-as-code"), "/resume-as-code/blog?page=2");
});

test("withBase keeps paths unchanged when the base is the root", () => {
  assert.equal(withBase("/blog", "/"), "/blog");
  assert.equal(withBase("/", "/"), "/");
  assert.equal(withBase("/blog", undefined), "/blog");
});

test("withBase leaves external, protocol-relative, anchor and relative values alone", () => {
  for (const value of [
    "https://example.com/a",
    "mailto:elena@example.com",
    "//cdn.example.com/x.png",
    "#contact",
    "photo.jpg",
    "",
  ]) {
    assert.equal(withBase(value, "/resume-as-code"), value);
  }
});

test("toAbsolute builds absolute URLs with site and base", () => {
  assert.equal(
    toAbsolute("/og_image.png", "https://tes23.github.io", "/resume-as-code"),
    "https://tes23.github.io/resume-as-code/og_image.png",
  );
  assert.equal(toAbsolute("/blog/post", "https://example.com", "/"), "https://example.com/blog/post");
  assert.equal(toAbsolute("og_image.png", "https://example.com", "/"), "https://example.com/og_image.png");
});

test("toAbsolute keeps absolute URLs and works without a site", () => {
  assert.equal(toAbsolute("https://cdn.example.com/a.png", "https://example.com", "/x"), "https://cdn.example.com/a.png");
  assert.equal(toAbsolute("/a.png", undefined, "/x"), "/x/a.png");
});
