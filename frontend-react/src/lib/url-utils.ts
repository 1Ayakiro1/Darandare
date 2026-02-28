/**
 * URL and path safety utilities for user-generated links.
 * Prevents XSS via javascript: / data: and open redirects.
 */

/** Only http and https are allowed for href attributes. */
const SAFE_PROTOCOL_REGEX = /^https?:\/\//i;

/**
 * Returns true if the string is a safe URL for use in href (http or https only).
 * Rejects javascript:, data:, vbscript:, and protocol-relative //.
 */
export function isSafeHrefUrl(url: string): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('//')) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return false;
  }
  return SAFE_PROTOCOL_REGEX.test(trimmed);
}

/**
 * Returns a URL safe for href, or null if unsafe.
 * - If input already has http(s) and passes validation, returns it (trimmed).
 * - If input has no protocol, prepends https:// and validates.
 * - Otherwise returns null.
 */
export function getSafeHrefUrl(input: string): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (isSafeHrefUrl(trimmed)) return trimmed;
  if (!trimmed.startsWith('//') && !/^[a-z-]+:/i.test(trimmed)) {
    const withHttps = `https://${trimmed}`;
    if (isSafeHrefUrl(withHttps)) return withHttps;
  }
  return null;
}

/**
 * Returns true if the path is safe for client-side navigation (relative path).
 * Prevents open redirect: path must start with exactly one "/", not "//".
 */
export function isSafeRelativePath(path: string): boolean {
  if (typeof path !== 'string') return false;
  const trimmed = path.trim();
  if (trimmed === '' || !trimmed.startsWith('/')) return false;
  if (trimmed.startsWith('//')) return false;
  return true;
}

/**
 * Returns path for navigate() if safe, otherwise null.
 */
export function getSafeRelativePath(path: string): string | null {
  return isSafeRelativePath(path) ? path.trim() : null;
}
