/**
 * Shared constants and types for CreateArticlePage and EditArticlePage.
 */

export const EXCERPT_MAX_LENGTH = 500
export const TITLE_MAX_LENGTH = 200
export const CONTENT_MAX_LENGTH = 20000
export const TAG_MAX_LENGTH = 20
export const MAX_TAGS = 10
/** Maximum hubs (topics) per article; enforced in DB, API, and UI */
export const MAX_ARTICLE_HUBS = 3
export const DRAFT_SAVE_COOLDOWN = 2000 // 2 секунды между сохранениями
export const UPLOAD_PREVIEW_ENABLED = true // включена локальная загрузка превью
export const MAX_IMAGE_SIZE = 2 * 1024 * 1024 // 2 МБ

export type NavDisplayStyle =
  | 'progress'
  | 'dots'
  | 'breadcrumbs'
  | 'tabs'
  | 'stepper'
  | 'minimal'
  | 'pills'
  | 'bar'
  | 'numbers'
  | 'compact'
  | 'slider'
  | 'dots-simple'

export type NavStyleConfig = {
  allowedWidths: ('full' | 'limited')[]
  supportsStepLabel: boolean
  supportsArrows: boolean
  supportsStepIcons: boolean
  supportsProgress: boolean
  supportsCompactSpacing: boolean
  supportsAnimations: boolean
  supportsWrapping: boolean
}

export const NAV_STYLE_CONFIGS: Record<NavDisplayStyle, NavStyleConfig> = {
  progress: {
    allowedWidths: ['full', 'limited'],
    supportsStepLabel: true,
    supportsArrows: true,
    supportsStepIcons: false,
    supportsProgress: true,
    supportsCompactSpacing: true,
    supportsAnimations: true,
    supportsWrapping: false,
  },
  dots: {
    allowedWidths: ['limited'],
    supportsStepLabel: true,
    supportsArrows: false,
    supportsStepIcons: false,
    supportsProgress: false,
    supportsCompactSpacing: false,
    supportsAnimations: true,
    supportsWrapping: false,
  },
  breadcrumbs: {
    allowedWidths: ['full'],
    supportsStepLabel: true,
    supportsArrows: false,
    supportsStepIcons: true,
    supportsProgress: false,
    supportsCompactSpacing: true,
    supportsAnimations: false,
    supportsWrapping: true,
  },
  tabs: {
    allowedWidths: ['full'],
    supportsStepLabel: true,
    supportsArrows: false,
    supportsStepIcons: true,
    supportsProgress: false,
    supportsCompactSpacing: true,
    supportsAnimations: false,
    supportsWrapping: true,
  },
  stepper: {
    allowedWidths: ['limited'],
    supportsStepLabel: true,
    supportsArrows: false,
    supportsStepIcons: false,
    supportsProgress: false,
    supportsCompactSpacing: true,
    supportsAnimations: true,
    supportsWrapping: false,
  },
  minimal: {
    allowedWidths: ['full', 'limited'],
    supportsStepLabel: true,
    supportsArrows: true,
    supportsStepIcons: false,
    supportsProgress: true,
    supportsCompactSpacing: true,
    supportsAnimations: false,
    supportsWrapping: false,
  },
  pills: {
    allowedWidths: ['full', 'limited'],
    supportsStepLabel: true,
    supportsArrows: false,
    supportsStepIcons: true,
    supportsProgress: false,
    supportsCompactSpacing: true,
    supportsAnimations: false,
    supportsWrapping: true,
  },
  bar: {
    allowedWidths: ['full', 'limited'],
    supportsStepLabel: true,
    supportsArrows: true,
    supportsStepIcons: false,
    supportsProgress: true,
    supportsCompactSpacing: true,
    supportsAnimations: true,
    supportsWrapping: false,
  },
  numbers: {
    allowedWidths: ['limited'],
    supportsStepLabel: false,
    supportsArrows: false,
    supportsStepIcons: false,
    supportsProgress: false,
    supportsCompactSpacing: false,
    supportsAnimations: true,
    supportsWrapping: true,
  },
  compact: {
    allowedWidths: ['full', 'limited'],
    supportsStepLabel: true,
    supportsArrows: true,
    supportsStepIcons: true,
    supportsProgress: false,
    supportsCompactSpacing: true,
    supportsAnimations: false,
    supportsWrapping: false,
  },
  slider: {
    allowedWidths: ['full', 'limited'],
    supportsStepLabel: true,
    supportsArrows: true,
    supportsStepIcons: true,
    supportsProgress: true,
    supportsCompactSpacing: true,
    supportsAnimations: true,
    supportsWrapping: false,
  },
  'dots-simple': {
    allowedWidths: ['limited'],
    supportsStepLabel: true,
    supportsArrows: false,
    supportsStepIcons: false,
    supportsProgress: false,
    supportsCompactSpacing: false,
    supportsAnimations: true,
    supportsWrapping: false,
  },
}

export type NavSettings = {
  navWidth: 'full' | 'limited'
  showStepLabel: boolean
  showArrows: boolean
  compactSpacing: boolean
  animateTransitions: boolean
  showStepIcons: boolean
  showProgress: boolean
  stepClickable: boolean
  allowWrapping: boolean
}

export const defaultNavSettings: NavSettings = {
  navWidth: 'limited',
  showStepLabel: true,
  showArrows: true,
  compactSpacing: false,
  animateTransitions: true,
  showStepIcons: true,
  showProgress: true,
  stepClickable: true,
  allowWrapping: false,
}

export function getCreateArticleNavSettingsKey(style: NavDisplayStyle): string {
  return `createArticleNavSettings_${style}`
}
