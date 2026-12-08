import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { plan } = require("../scripts/hairpop/run.cjs");
const ROOT = resolve(import.meta.dirname, "..");

// A throw-away project root that reuses the real build-cv.cjs.
function tempRoot(folders: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "hairpop-test-"));
  mkdirSync(join(root, "scripts"), { recursive: true });
  writeFileSync(join(root, "scripts", "build-cv.cjs"), `module.exports = require(${JSON.stringify(join(ROOT, "scripts", "build-cv.cjs"))});`);
  for (const [name, yaml] of Object.entries(folders)) {
    mkdirSync(join(root, name, "assets"), { recursive: true });
    writeFileSync(join(root, name, "cv.yaml"), yaml);
  }
  writeFileSync(join(root, "photo.jpg"), "x");
  return root;
}

test("avatar writes the website file named in cv.yaml and the PDF photo into cv/private", () => {
  const root = tempRoot({ "cv/private": "person:\n  name: T\n  avatar: /me.webp\n", "cv/example": "person:\n  name: E\n" });
  try {
    const p = plan({ argv: [join(root, "photo.jpg"), "--mirror-pdf"], env: {}, root });
    assert.equal(p.mode, "cv");
    assert.equal(p.source, "private");
    assert.deepEqual(p.writes, [join(root, "cv/private/public/me.webp"), join(root, "cv/private/assets/photo-cutout.png")]);
    assert.ok(p.pyArgs.includes("--mirror-pdf"));
    assert.ok(p.pyArgs.includes("--site-out") && p.pyArgs.includes("--pdf-out"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("avatar refuses to overwrite the tracked example unless forced", () => {
  const root = tempRoot({ "cv/example": "person:\n  name: E\n  avatar: /avatar.webp\n" });
  try {
    assert.throws(() => plan({ argv: [join(root, "photo.jpg")], env: {}, root }), /cv\/example/);
    assert.throws(() => plan({ argv: [join(root, "photo.jpg")], env: { CV_DIR: "cv/example" }, root }), /cv\/example/);
    assert.equal(plan({ argv: [join(root, "photo.jpg"), "--force-example"], env: {}, root }).source, "example");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("avatar finds assets/photo-source.* and rejects an avatar path outside public/", () => {
  const root = tempRoot({ "cv/private": "person:\n  name: T\n", other: "person:\n  name: O\n  avatar: ../../evil.webp\n" });
  try {
    assert.throws(() => plan({ argv: [], env: {}, root }), /no photo given/);
    writeFileSync(join(root, "cv/private/assets/photo-source.png"), "x");
    const p = plan({ argv: [], env: {}, root });
    assert.equal(p.pyArgs[0], join(root, "cv/private/assets/photo-source.png"));
    assert.equal(p.writes[0], join(root, "cv/private/public/avatar.webp"));
    assert.throws(() => plan({ argv: [join(root, "photo.jpg")], env: { CV_DIR: "other" }, root }), /outside public/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("raw mode passes everything through and needs the photo first", () => {
  const p = plan({ argv: ["photo.jpg", "-o", "x.webp", "--zoom", "1.5"], env: {}, root: ROOT });
  assert.equal(p.mode, "raw");
  assert.deepEqual(p.pyArgs, ["photo.jpg", "-o", "x.webp", "--zoom", "1.5"]);
  assert.throws(() => plan({ argv: ["-o", "x.webp"], env: {}, root: ROOT }), /photo as first argument/);
});
