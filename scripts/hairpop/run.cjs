#!/usr/bin/env node
/**
 * pnpm avatar: make the "hair pop-out" profile photo for the website and the PDF CVs.
 *
 *   pnpm avatar                          photo from <source>/assets/photo-source.(jpg|png|webp)
 *   pnpm avatar photo.jpg                any photo
 *   pnpm avatar photo.jpg --mirror-pdf   flip the PDF copy so the person faces the text
 *   pnpm avatar photo.jpg --zoom 1.5     any option of scripts/hairpop/hairpop.py
 *   pnpm avatar photo.jpg -o out.webp    raw mode: one file anywhere, no CV folder involved
 *
 * <source> is the same folder pnpm cv uses: $CV_DIR, else cv/private/, else cv/example/.
 * It writes the website avatar to <source>/public/<person.avatar from cv.yaml> and the PDF
 * photo to <source>/assets/photo-cutout.png. The tracked example is protected: use
 * --force-example to overwrite it.
 *
 * Python 3.9+ is needed. The first run creates .venv-hairpop/ in the project root and
 * installs requirements.txt there (nothing is installed globally).
 */
const { spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "..");
const SOURCE_NAMES = ["jpg", "jpeg", "png", "webp"].map((e) => `photo-source.${e}`);

function sourcePhoto(dir) {
  for (const n of SOURCE_NAMES) {
    const p = path.join(dir, "assets", n);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

/** Decide what to run. Pure: no side effects except reading cv.yaml. Throws Error with a user message. */
function plan({ argv, env = process.env, root = ROOT }) {
  const args = argv[0] === "--" ? argv.slice(1) : argv;
  const raw = args.some((a) => ["-o", "--out", "--cutout-only", "--site-out", "--pdf-out"].includes(a));
  const dryRun = args.includes("--dry-run");
  if (raw) {
    const passthrough = args.filter((a) => a !== "--dry-run");
    if (passthrough.length === 0 || passthrough[0].startsWith("-")) {
      throw new Error("raw mode needs the photo as first argument: pnpm avatar <photo> -o <output>");
    }
    return { mode: "raw", pyArgs: passthrough, writes: [], dryRun };
  }

  const { resolveCvDir, loadCv } = require(path.join(root, "scripts", "build-cv.cjs"));
  const { dir, source } = resolveCvDir({ root, env });
  if ((source === "example" || dir === path.join(root, "cv", "example")) && !args.includes("--force-example")) {
    throw new Error(
      "this would overwrite the tracked example in cv/example/. Create your own folder first\n" +
      "  (cp -r cv/example cv/private), or point CV_DIR at another folder, or add --force-example."
    );
  }

  let photo = args[0] && !args[0].startsWith("-") ? path.resolve(process.cwd(), args[0]) : null;
  let rest = photo ? args.slice(1) : args;
  if (!photo) {
    photo = sourcePhoto(dir);
    if (!photo) {
      throw new Error(
        `no photo given and none found at ${path.relative(root, path.join(dir, "assets"))}/photo-source.(jpg|png|webp).\n` +
        "  Usage: pnpm avatar <photo.jpg>"
      );
    }
  }
  if (!fs.existsSync(photo)) throw new Error(`photo not found: ${photo}`);

  const person = loadCv(dir).data.person ?? {};
  const avatarName = String(person.avatar || "/avatar.webp").replace(/^\/+/, "");
  const sitePath = path.resolve(dir, "public", avatarName);
  if (path.relative(path.join(dir, "public"), sitePath).startsWith("..")) {
    throw new Error(`person.avatar points outside public/: ${person.avatar}`);
  }
  const pdfPath = path.join(dir, "assets", "photo-cutout.png");

  const pyArgs = [photo, "--site-out", sitePath, "--pdf-out", pdfPath];
  for (const a of rest) if (a !== "--dry-run" && a !== "--force-example") pyArgs.push(a);
  return { mode: "cv", pyArgs, writes: [sitePath, pdfPath], dryRun, source, dir };
}

const isWin = process.platform === "win32";
const venv = path.join(ROOT, ".venv-hairpop");
const venvPy = path.join(venv, isWin ? "Scripts" : "bin", isWin ? "python.exe" : "python");
const req = path.join(__dirname, "requirements.txt");
const stamp = path.join(venv, ".requirements.sha1");

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: "inherit" });
  if (r.error) throw r.error;
  return r.status ?? 1;
}

function findPython() {
  for (const c of isWin ? ["py", "python"] : ["python3", "python"]) {
    const r = spawnSync(c, ["--version"], { encoding: "utf8" });
    if (!r.error && r.status === 0) return c;
  }
  throw new Error("Python 3 not found on PATH. Install Python 3.9 or newer and try again.");
}

function ensureEnv() {
  const hash = crypto.createHash("sha1").update(fs.readFileSync(req)).digest("hex");
  if (fs.existsSync(venvPy) && fs.existsSync(stamp) && fs.readFileSync(stamp, "utf8") === hash) return;
  console.log("avatar: setting up the Python environment in .venv-hairpop/ (first run only, about a minute)...");
  // --clear also rebuilds a half-finished environment from an earlier failed run
  if (run(findPython(), ["-m", "venv", "--clear", venv]) !== 0) throw new Error("could not create the virtualenv");
  if (run(venvPy, ["-m", "pip", "install", "--quiet", "--disable-pip-version-check", "-r", req]) !== 0) {
    throw new Error("pip install failed");
  }
  fs.writeFileSync(stamp, hash);
}

function main(argv) {
  const p = plan({ argv });
  if (p.dryRun) {
    console.log(JSON.stringify({ mode: p.mode, source: p.source ?? null, writes: p.writes.map((w) => path.relative(ROOT, w)) }, null, 2));
    return 0;
  }
  ensureEnv();
  return run(venvPy, ["-I", path.join(__dirname, "hairpop.py"), ...p.pyArgs]);
}

module.exports = { plan, sourcePhoto };

if (require.main === module) {
  try {
    process.exit(main(process.argv.slice(2)));
  } catch (e) {
    console.error(`avatar: ${e.message}`);
    process.exit(1);
  }
}
