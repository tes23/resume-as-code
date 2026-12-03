import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const SCRIPTS = resolve(import.meta.dirname, "..", "scripts");
const SECRET = "Zanzibar Widgets";

function repo() {
  const dir = mkdtempSync(join(tmpdir(), "leaks-test-"));
  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args], {
      cwd: dir,
      stdio: "pipe",
    });
  git("init", "-q", "-b", "main");
  const list = join(dir, "..", `${dir.split("/").pop()}-words.txt`);
  writeFileSync(list, `# private words\n\n${SECRET}\n`);
  return { dir, git, list };
}

function check(dir: string, list: string | undefined, ...args: string[]) {
  const env = { ...process.env };
  delete env.CV_LEAK_WORDLIST;
  if (list) env.CV_LEAK_WORDLIST = list;
  const r = spawnSync("sh", [join(SCRIPTS, "check-leaks.sh"), ...args], { cwd: dir, env, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("staged files with a private word fail, without printing the word", () => {
  const { dir, git, list } = repo();
  try {
    writeFileSync(join(dir, "ok.txt"), "nothing to see\n");
    writeFileSync(join(dir, "bad file.md"), "line one\nworked at zanzibar widgets\n");
    git("add", ".");
    const r = check(dir, list, "--staged");
    assert.equal(r.code, 1);
    assert.match(r.out, /bad file\.md:2/);
    assert.equal(r.out.toLowerCase().includes(SECRET.toLowerCase()), false);
    assert.equal(r.out.includes("ok.txt"), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(list, { force: true });
  }
});

test("a private word in a file name is caught", () => {
  const { dir, git, list } = repo();
  try {
    writeFileSync(join(dir, "Zanzibar Widgets logo.svg"), "<svg/>\n");
    git("add", ".");
    const r = check(dir, list, "--staged");
    assert.equal(r.code, 1);
    assert.match(r.out, /\(file name\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(list, { force: true });
  }
});

test("clean changes pass and a missing word list skips the check", () => {
  const { dir, git, list } = repo();
  try {
    writeFileSync(join(dir, "ok.txt"), "nothing to see\n");
    git("add", ".");
    assert.equal(check(dir, list, "--staged").code, 0);
    const skipped = check(dir, join(dir, "missing.txt"), "--staged");
    assert.equal(skipped.code, 0);
    assert.match(skipped.out, /skipping/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(list, { force: true });
  }
});

test("--history finds words in old commits and commit messages", () => {
  const { dir, git, list } = repo();
  try {
    writeFileSync(join(dir, "a.txt"), "Zanzibar Widgets\n");
    git("add", ".");
    git("commit", "-q", "-m", "First");
    writeFileSync(join(dir, "a.txt"), "clean now\n");
    git("commit", "-q", "-am", "Mention zanzibar widgets");
    assert.equal(check(dir, list, "--all").code, 0, "the working tree is clean");
    const r = check(dir, list, "--history");
    assert.equal(r.code, 1);
    assert.match(r.out, /:a\.txt/);
    assert.match(r.out, /\(commit message\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(list, { force: true });
  }
});

test("--message checks a commit message file and ignores comment lines", () => {
  const { dir, list } = repo();
  try {
    const msg = join(dir, "MSG");
    writeFileSync(msg, "Add a page\n# zanzibar widgets in a comment is fine\n");
    assert.equal(check(dir, list, "--message", msg).code, 0);
    writeFileSync(msg, "Add the Zanzibar Widgets logo\n");
    assert.equal(check(dir, list, "--message", msg).code, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(list, { force: true });
  }
});

test("install-hooks installs both hooks and never overwrites an existing one", () => {
  const { dir, list } = repo();
  try {
    const install = () => execFileSync("sh", [join(SCRIPTS, "install-hooks.sh")], { cwd: dir, encoding: "utf8" });
    writeFileSync(join(dir, ".git", "hooks", "commit-msg"), "#!/bin/sh\nexit 0\n");
    const out = install();
    assert.ok(existsSync(join(dir, ".git", "hooks", "pre-commit")));
    assert.match(readFileSync(join(dir, ".git", "hooks", "pre-commit"), "utf8"), /sh "\$c" --staged/);
    // This temporary repository has no scripts/check-leaks.sh, so the hook must let the commit through.
    assert.equal(spawnSync("sh", [join(dir, ".git", "hooks", "pre-commit")], { cwd: dir }).status, 0);
    assert.equal(readFileSync(join(dir, ".git", "hooks", "commit-msg"), "utf8"), "#!/bin/sh\nexit 0\n");
    assert.match(out, /commit-msg exists, not changed/);
    assert.match(install(), /pre-commit already runs the leak check/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(list, { force: true });
  }
});
