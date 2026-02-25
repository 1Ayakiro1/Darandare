/**
 * Shared constants for channels and channel posts.
 * Enforce same limits in DB (CHECK/VARCHAR), API (validation), and UI (maxLength, file size).
 */

export const CHANNEL_NAME_MAX_LENGTH = 100
export const CHANNEL_DESCRIPTION_MAX_LENGTH = 500
export const CHANNEL_SLUG_MAX_LENGTH = 100
/** 2 MB — same as articles preview */
export const CHANNEL_AVATAR_MAX_SIZE = 2 * 1024 * 1024
/** 2 MB — channel banner (optional) */
export const CHANNEL_BANNER_MAX_SIZE = 2 * 1024 * 1024
/** Max hubs per channel (same as articles) */
export const MAX_CHANNEL_HUBS = 3

export const POST_TITLE_MAX_LENGTH = 200
export const POST_CONTENT_MAX_LENGTH = 10_000
export const POST_PREVIEW_IMAGE_MAX_SIZE = 2 * 1024 * 1024 // 2 MB
export const POST_COMMENT_MAX_LENGTH = 5000
