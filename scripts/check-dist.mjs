// Checks the built site in dist/ for links that would break under a base path.
// Every root-relative href/src in the HTML must start with SITE_BASE and point to a file in dist/.
// Usage: SITE_BASE=/resume-as-code node scripts/check-dist.mjs [distDir]
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const distDir = process.argv[2] ?? "dist";
const base = (process.env.SITE_BASE ?? "/").replace(/\/+$/, "");

if (!existsSync(distDir)) {
  console.error(`check-dist: ${distDir}/ not found, run the build first`);
  process.exit(1);
}

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

function targetExists(pathname) {
  const decoded = decodeURIComponent(pathname.slice(base.length)) || "/";
  const local = join(distDir, decoded);
  if (decoded.endsWith("/")) return existsSync(join(local, "index.html"));
  return existsSync(local) || existsSync(join(local, "index.html")) || existsSync(`${local}.html`);
}

const problems = [];
const files = htmlFiles(distDir);
let checked = 0;

for (const file of files) {
  const html = readFileSync(file, "utf8");
  for (const match of html.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
    const value = match[1];
    const pathname = value.split(/[?#]/)[0];
    checked++;
    if (base && pathname !== base && !pathname.startsWith(`${base}/`)) {
      problems.push(`${relative(distDir, file)}: ${value} does not start with the base ${base}/`);
    } else if (!targetExists(pathname)) {
      problems.push(`${relative(distDir, file)}: ${value} points to a missing file`);
    }
  }
}

if (problems.length) {
  console.error(`check-dist: ${problems.length} problem(s) in ${files.length} HTML files:`);
  for (const p of [...new Set(problems)]) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`check-dist: ${checked} internal links in ${files.length} HTML files are OK (base "${base || "/"}")`);
