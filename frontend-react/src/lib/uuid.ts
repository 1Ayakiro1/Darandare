/**
 * UUID validation for profile IDs, follow targets, and other Supabase UUID columns.
 * Use before passing user-controlled IDs to API to avoid invalid requests.
 */

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns true if the value is a valid UUID v4-style string.
 */
export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.length > 0 && UUID_REGEX.test(value.trim());
}

/**
 * Returns the trimmed UUID string if valid, otherwise throws.
 * Use in API layer when invalid UUID must be a hard error.
 */
export function validateUuid(id: string): string {
  const trimmed = typeof id === 'string' ? id.trim() : '';
  if (!trimmed || !UUID_REGEX.test(trimmed)) {
    throw new Error(`Invalid UUID format: ${id}`);
  }
  return trimmed;
}
