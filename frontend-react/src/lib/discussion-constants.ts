/**
 * Constants for discussion forms (CreateDiscussionPage, etc.).
 * Aligns with create-edit/constants for articles where applicable.
 */

/** Max length for discussion title (DB constraint) */
export const DISCUSSION_TITLE_MAX_LENGTH = 300
/** Min length for discussion content */
export const DISCUSSION_CONTENT_MIN_LENGTH = 10
/** Max length for discussion content (reasonable limit) */
export const DISCUSSION_CONTENT_MAX_LENGTH = 10000
/** Max tags per discussion */
export const DISCUSSION_MAX_TAGS = 5
/** Max length per tag (aligned with articles) */
export const DISCUSSION_TAG_MAX_LENGTH = 20
