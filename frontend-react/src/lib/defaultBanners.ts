/**
 * Default profile banners available to all users.
 * Custom image upload is restricted to Voyager subscribers.
 *
 * Each banner is an SVG data URI — lightweight, resolution-independent,
 * and storable as a regular URL in the database.
 */

export interface DefaultBanner {
  id: string
  name: string
  /** CSS gradient for preview cards */
  preview: string
  /** SVG data URI stored as cover_url */
  dataUri: string
}

function makeSvg(gradientDefs: string, rectFill: string, width = 1200, height = 300): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs>${gradientDefs}</defs><rect width="${width}" height="${height}" fill="${rectFill}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function linearGradient(id: string, x1: string, y1: string, x2: string, y2: string, stops: string): string {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`
}

function stop(offset: string, color: string): string {
  return `<stop offset="${offset}" stop-color="${color}"/>`
}

export const DEFAULT_BANNERS: DefaultBanner[] = [
  {
    id: 'sunset',
    name: 'Sunset',
    preview: 'linear-gradient(135deg, #f97316, #ec4899, #8b5cf6)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#f97316') + stop('50%', '#ec4899') + stop('100%', '#8b5cf6')),
      'url(#g)'),
  },
  {
    id: 'ocean',
    name: 'Ocean',
    preview: 'linear-gradient(135deg, #0ea5e9, #3b82f6, #6366f1)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#0ea5e9') + stop('50%', '#3b82f6') + stop('100%', '#6366f1')),
      'url(#g)'),
  },
  {
    id: 'forest',
    name: 'Forest',
    preview: 'linear-gradient(135deg, #22c55e, #14b8a6, #0ea5e9)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#22c55e') + stop('50%', '#14b8a6') + stop('100%', '#0ea5e9')),
      'url(#g)'),
  },
  {
    id: 'aurora',
    name: 'Aurora',
    preview: 'linear-gradient(135deg, #a855f7, #6366f1, #0ea5e9, #22c55e)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#a855f7') + stop('33%', '#6366f1') + stop('66%', '#0ea5e9') + stop('100%', '#22c55e')),
      'url(#g)'),
  },
  {
    id: 'midnight',
    name: 'Midnight',
    preview: 'linear-gradient(135deg, #1e1b4b, #312e81, #4338ca)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#1e1b4b') + stop('50%', '#312e81') + stop('100%', '#4338ca')),
      'url(#g)'),
  },
  {
    id: 'cherry',
    name: 'Cherry',
    preview: 'linear-gradient(135deg, #f43f5e, #e11d48, #9f1239)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#f43f5e') + stop('50%', '#e11d48') + stop('100%', '#9f1239')),
      'url(#g)'),
  },
  {
    id: 'golden',
    name: 'Golden',
    preview: 'linear-gradient(135deg, #fbbf24, #f59e0b, #d97706)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#fbbf24') + stop('50%', '#f59e0b') + stop('100%', '#d97706')),
      'url(#g)'),
  },
  {
    id: 'lavender',
    name: 'Lavender',
    preview: 'linear-gradient(135deg, #c4b5fd, #a78bfa, #8b5cf6)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#c4b5fd') + stop('50%', '#a78bfa') + stop('100%', '#8b5cf6')),
      'url(#g)'),
  },
  {
    id: 'carbon',
    name: 'Carbon',
    preview: 'linear-gradient(135deg, #18181b, #27272a, #3f3f46)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#18181b') + stop('50%', '#27272a') + stop('100%', '#3f3f46')),
      'url(#g)'),
  },
  {
    id: 'peach',
    name: 'Peach',
    preview: 'linear-gradient(135deg, #fda4af, #fb7185, #f43f5e)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#fda4af') + stop('50%', '#fb7185') + stop('100%', '#f43f5e')),
      'url(#g)'),
  },
  {
    id: 'cyber',
    name: 'Cyber',
    preview: 'linear-gradient(135deg, #06b6d4, #8b5cf6, #ec4899)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#06b6d4') + stop('50%', '#8b5cf6') + stop('100%', '#ec4899')),
      'url(#g)'),
  },
  {
    id: 'ember',
    name: 'Ember',
    preview: 'linear-gradient(135deg, #dc2626, #ea580c, #f59e0b)',
    dataUri: makeSvg(
      linearGradient('g', '0%', '0%', '100%', '100%',
        stop('0%', '#dc2626') + stop('50%', '#ea580c') + stop('100%', '#f59e0b')),
      'url(#g)'),
  },
]
