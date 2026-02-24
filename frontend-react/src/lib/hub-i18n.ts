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

/**
 * Localized hub group display name: uses hubGroups.<slug> from locales, fallback to group.name from API.
 */
export function getHubGroupDisplayName(
  group: { name: string; slug: string },
  t: (key: string) => string
): string {
  const key = `hubGroups.${group.slug}`;
  const translated = t(key);
  return translated !== key ? translated : group.name;
}
