// Helpers for internal links when the site is served from a sub-path,
// for example https://<user>.github.io/<repo>/ on GitHub Pages.
// The base comes from `base` in astro.config.mjs (SITE_BASE), the origin from `site` (SITE_URL).

function trimBase(base: string | undefined): string {
  return (base ?? "/").replace(/\/+$/, "");
}

/** Prefixes a root-relative path ("/blog") with the base path. Other values are returned unchanged. */
export function withBase(path: string, base: string | undefined): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${trimBase(base)}${path}`;
}

/** Turns a path into an absolute URL on the site. Absolute URLs are returned unchanged. */
export function toAbsolute(path: string, site: string | undefined, base: string | undefined): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return path;
  const relative = withBase(path.startsWith("/") ? path : `/${path}`, base);
  return site ? new URL(relative, site).href : relative;
}

// import.meta.env is read inside the functions so that the pure helpers above
// can be imported by `node --test`, where Vite does not provide it.

/** Root-relative path with the configured base, e.g. url("/blog") -> "/resume-as-code/blog". */
export function url(path: string): string {
  return withBase(path, import.meta.env.BASE_URL);
}

/** Absolute URL with the configured site and base, for canonical, Open Graph and JSON-LD. */
export function absoluteUrl(path: string): string {
  return toAbsolute(path, import.meta.env.SITE, import.meta.env.BASE_URL);
}
