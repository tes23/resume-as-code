import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const vault = require("../scripts/cv-vault.cjs");

const has = (cmd: string, args = ["--version"]) => {
  try {
    execFileSync(cmd, args, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};
let gnuTar = true;
try {
  vault.findGnuTar();
} catch {
  gnuTar = false;
}
const age = has("age") && has("age-keygen");

function privateFolder(root: string) {
  const dir = join(root, "private");
  mkdirSync(join(dir, ".git"), { recursive: true });
  writeFileSync(join(dir, "cv.yaml"), "person:\n  name: Test\n");
  writeFileSync(join(dir, ".git", "HEAD"), "ref: refs/heads/main\n");
  writeFileSync(join(dir, ".DS_Store"), "junk");
  return dir;
}

test("the snapshot tar is reproducible and leaves out .git and .DS_Store", { skip: !gnuTar && "GNU tar not installed" }, () => {
  const root = mkdtempSync(join(tmpdir(), "vault-test-"));
  try {
    const dir = privateFolder(root);
    const a = vault.packTar(dir);
    const b = vault.packTar(dir);
    assert.equal(vault.sha256(a), vault.sha256(b));
    const names = execFileSync("tar", ["-tf", "-"], { input: a }).toString();
    assert.ok(names.includes("cv.yaml"));
    assert.equal(names.includes(".git"), false);
    assert.equal(names.includes(".DS_Store"), false);
    writeFileSync(join(dir, "cv.yaml"), "person:\n  name: Changed\n");
    assert.notEqual(vault.sha256(vault.packTar(dir)), vault.sha256(a));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("backup skips unchanged content and restore brings it back", { skip: !(gnuTar && age) && "age or GNU tar not installed" }, () => {
  const root = mkdtempSync(join(tmpdir(), "vault-test-"));
  try {
    const dir = privateFolder(root);
    const vaultDir = join(root, "vault");
    const key = join(root, "test.key");
    execFileSync("age-keygen", ["-o", key], { stdio: "ignore" });
    const recipient = execFileSync("age-keygen", ["-y", key]).toString();
    writeFileSync(join(dir, "age-recipients.txt"), recipient);
    const log = () => {};

    assert.equal(vault.backup({ privateDir: dir, vaultDir, log }).changed, true);
    assert.ok(readFileSync(join(vaultDir, vault.SNAPSHOT)).toString("latin1").startsWith("age-encryption.org/v1"));
    assert.equal(vault.backup({ privateDir: dir, vaultDir, log }).changed, false);

    const target = join(root, "restored");
    vault.restore({ privateDir: target, vaultDir, identity: key, log });
    assert.equal(readFileSync(join(target, "cv.yaml"), "utf8"), "person:\n  name: Test\n");
    assert.equal(existsSync(join(target, ".git")), false);
    assert.throws(() => vault.restore({ privateDir: target, vaultDir, identity: key, log }), /not empty/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("restore needs an identity file", () => {
  assert.throws(() => vault.restore({ privateDir: "/nonexistent", vaultDir: "/nonexistent", identity: undefined, log: () => {} }), /--identity/);
});
