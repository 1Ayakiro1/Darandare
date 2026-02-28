/**
 * Shared constants for blogs and blog posts.
 * Enforce same limits in DB (CHECK/VARCHAR), API (validation), and UI (maxLength, file size).
 */

export const BLOG_NAME_MAX_LENGTH = 100
export const BLOG_DESCRIPTION_MAX_LENGTH = 500
export const BLOG_SLUG_MAX_LENGTH = 100
/** 2 MB — same as articles preview */
export const BLOG_AVATAR_MAX_SIZE = 2 * 1024 * 1024
/** 2 MB — blog banner (optional) */
export const BLOG_BANNER_MAX_SIZE = 2 * 1024 * 1024
/** Max hubs per blog (same as articles) */
export const MAX_BLOG_HUBS = 3

export const POST_TITLE_MAX_LENGTH = 200
export const POST_CONTENT_MAX_LENGTH = 10_000
export const POST_PREVIEW_IMAGE_MAX_SIZE = 2 * 1024 * 1024 // 2 MB
export const POST_COMMENT_MAX_LENGTH = 5000
