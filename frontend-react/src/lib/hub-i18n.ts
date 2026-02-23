/**
 * Localized hub display name: uses hubs.<slug> from locales, fallback to hub.name from API.
 */
export function getHubDisplayName(
  hub: { name: string; slug: string },
  t: (key: string) => string
): string {
  const key = `hubs.${hub.slug}`;
  const translated = t(key);
  return translated !== key ? translated : hub.name;
}
