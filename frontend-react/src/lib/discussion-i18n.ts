/**
 * Localized discussion category and group names.
 * Uses root-level forumCategoryLabels.<slug> and forumCategoryGroupLabels.<slug>
 * so lookup is unambiguous (no nesting under other "discussions" keys).
 */
const FORUM_CATEGORY_KEY = 'forumCategoryLabels'
const FORUM_GROUP_KEY = 'forumCategoryGroupLabels'

export function getDiscussionCategoryDisplayName(
  slug: string,
  t: (key: string) => string,
  fallbackName?: string
): string {
  const key = `${FORUM_CATEGORY_KEY}.${slug}`
  const translated = t(key)
  return translated !== key ? translated : (fallbackName ?? slug)
}

/** Normalize API group_name to a stable slug for locale keys. */
export function discussionCategoryGroupNameToSlug(groupName: string): string {
  return groupName
    .toLowerCase()
    .replace(/\s*&\s*/g, '-')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
}

export function getDiscussionCategoryGroupDisplayName(
  groupName: string,
  t: (key: string) => string
): string {
  const slug = discussionCategoryGroupNameToSlug(groupName)
  const key = `${FORUM_GROUP_KEY}.${slug}`
  const translated = t(key)
  return translated !== key ? translated : groupName
}
