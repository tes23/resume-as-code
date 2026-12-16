// Decodes the e-mail address that scripts/build-cv.cjs (encodeEmail) stores in the website data.
// The address is put together only when a visitor clicks, so it is never plain text in the page.
const EMAIL_KEY = "resume-as-code";

export function decodeEmail(code: string): string {
  if (!code) return "";
  const bytes = Uint8Array.from(atob(code), (c, i) => c.charCodeAt(0) ^ EMAIL_KEY.charCodeAt(i % EMAIL_KEY.length));
  return new TextDecoder().decode(bytes);
}

export function mailtoHref(code: string, subject?: string): string {
  const address = decodeEmail(code);
  if (!address) return "";
  return `mailto:${address}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
}

/** Opens the visitor's mail program. Call it from a click handler. */
export function openMail(code: string, subject?: string): void {
  const href = mailtoHref(code, subject);
  if (href) window.location.href = href;
}
