/**
 * Turnstile (CAPTCHA) feature flag.
 * Set VITE_TURNSTILE_ENABLED=false in .env to disable CAPTCHA and allow OAuth without verification.
 * To re-enable: set VITE_TURNSTILE_ENABLED=true (or remove the variable) and ensure VITE_TURNSTILE_SITE_KEY is set.
 */
export function isTurnstileEnabled(): boolean {
  return import.meta.env.VITE_TURNSTILE_ENABLED !== 'false'
}
