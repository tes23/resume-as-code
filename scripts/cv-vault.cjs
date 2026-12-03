#!/usr/bin/env node
/*
 * Encrypted off-machine backup of cv/private/ with age (https://age-encryption.org).
 *
 *   pnpm cv:backup                              pack cv/private/ (without .git) and encrypt it to
 *                                               cv/vault/cv-private.tar.gz.age, only if something changed
 *   pnpm cv:restore --identity <secret key>     decrypt the snapshot into an empty or missing cv/private/
 *
 * Encryption needs only the public keys in cv/private/age-recipients.txt.
 * Decryption needs one of the matching secret keys. Never put a secret key in this repository.
 * The tar is deterministic (sorted names, fixed times and owners), so the same content gives the same hash.
 * Needs: age, and GNU tar for backups (macOS: brew install age gnu-tar).
 */
const { execFileSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const SNAPSHOT = "cv-private.tar.gz.age";
const HASH_FILE = ".last-snapshot.sha256";
const MAX_BUFFER = 1 << 30;

function defaults(env = process.env) {
  return {
    privateDir: path.resolve(ROOT, env.CV_PRIVATE_DIR || "cv/private"),
    vaultDir: path.resolve(ROOT, env.CV_VAULT_DIR || "cv/vault"),
  };
}

function hasCommand(cmd, args = ["--version"]) {
  try {
    return execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"] }).toString();
  } catch {
    return null;
  }
}

/** GNU tar is needed for --sort and the other flags that make the archive reproducible. */
function findGnuTar() {
  for (const cmd of ["tar", "gtar"]) {
    const v = hasCommand(cmd);
    if (v && v.includes("GNU tar")) return cmd;
  }
  throw new Error("GNU tar not found (macOS: brew install gnu-tar)");
}

/** Deterministic tar of a folder, without .git and .DS_Store. */
function packTar(dir, tar = findGnuTar()) {
  const args = [
    "--sort=name", "--mtime=@0", "--owner=0", "--group=0", "--numeric-owner",
    "--exclude=./.git", "--exclude=./.DS_Store", "--exclude=.DS_Store",
    "-C", dir, "-cf", "-", ".",
  ];
  return execFileSync(tar, args, { maxBuffer: MAX_BUFFER });
}

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

function backup({ privateDir, vaultDir, force = false, log = console.log } = defaults()) {
  if (!fs.existsSync(path.join(privateDir, "cv.yaml"))) throw new Error(`no cv.yaml in ${privateDir}`);
  const recipients = path.join(privateDir, "age-recipients.txt");
  if (!fs.existsSync(recipients)) throw new Error(`missing ${recipients} (one age public key per line)`);
  if (!hasCommand("age")) throw new Error("age not found (https://age-encryption.org, macOS: brew install age)");

  const tar = packTar(privateDir);
  const hash = sha256(tar);
  const hashFile = path.join(vaultDir, HASH_FILE);
  const last = fs.existsSync(hashFile) ? fs.readFileSync(hashFile, "utf8").trim() : "";
  if (hash === last && !force) {
    log("cv:backup: no changes since the last snapshot");
    return { changed: false, hash };
  }

  fs.mkdirSync(vaultDir, { recursive: true });
  const out = path.join(vaultDir, SNAPSHOT);
  // Node's gzip header has no file name and a zero time, so the output only depends on the content.
  const gz = zlib.gzipSync(tar, { level: 9 });
  execFileSync("age", ["-R", recipients, "-o", out], { input: gz, maxBuffer: MAX_BUFFER });
  fs.writeFileSync(hashFile, hash + "\n");
  log(`cv:backup: wrote ${path.relative(process.cwd(), out)}`);
  log("Next: commit and push the vault repository, for example");
  log(`  git -C ${path.relative(process.cwd(), vaultDir) || "."} add ${SNAPSHOT} && git -C ${path.relative(process.cwd(), vaultDir) || "."} commit -m "Update snapshot" && git -C ${path.relative(process.cwd(), vaultDir) || "."} push`);
  return { changed: true, hash };
}

function restore({ privateDir, vaultDir, identity, log = console.log }) {
  if (!identity) throw new Error("pass the secret key file: pnpm cv:restore --identity /path/to/key");
  if (!fs.existsSync(identity)) throw new Error(`identity file not found: ${identity}`);
  const file = path.join(vaultDir, SNAPSHOT);
  if (!fs.existsSync(file)) throw new Error(`snapshot not found: ${file}`);
  if (fs.existsSync(privateDir) && fs.readdirSync(privateDir).length) {
    throw new Error(`${privateDir} is not empty. Move it away first, restore never overwrites.`);
  }
  if (!hasCommand("age")) throw new Error("age not found (https://age-encryption.org, macOS: brew install age)");

  const gz = execFileSync("age", ["-d", "-i", identity, file], { maxBuffer: MAX_BUFFER });
  fs.mkdirSync(privateDir, { recursive: true });
  execFileSync("tar", ["-xf", "-", "-C", privateDir], { input: zlib.gunzipSync(gz), maxBuffer: MAX_BUFFER });
  try {
    // Remember the restored state, so the next backup only runs after a real change.
    fs.writeFileSync(path.join(vaultDir, HASH_FILE), sha256(packTar(privateDir)) + "\n");
  } catch {
    // Without GNU tar the next backup simply writes a new snapshot.
  }
  log(`cv:restore: restored into ${path.relative(process.cwd(), privateDir)}`);
  return { restored: true };
}

function main(args) {
  const [command] = args;
  const opts = defaults();
  if (command === "backup") return backup({ ...opts, force: args.includes("--force") });
  if (command === "restore") {
    const i = args.indexOf("--identity");
    const identity = i >= 0 ? args[i + 1] : process.env.AGE_IDENTITY;
    return restore({ ...opts, identity: identity && path.resolve(identity) });
  }
  throw new Error("usage: cv-vault.cjs backup [--force] | restore --identity <secret key file>");
}

module.exports = { findGnuTar, packTar, sha256, backup, restore, main, SNAPSHOT, HASH_FILE };

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(`cv-vault: ${e.message}`);
    process.exit(1);
  }
}
