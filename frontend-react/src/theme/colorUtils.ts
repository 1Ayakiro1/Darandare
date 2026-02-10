/**
 * Утилиты для работы с цветами (hex, HSL) в темизации.
 */

export interface HslValue {
  h: number
  s: number
  l: number
}

export function normalizeHex(color: string | undefined, fallback: string): string {
  if (!color) return fallback
  let value = color.trim()
  if (!value.startsWith('#')) {
    value = `#${value}`
  }
  if (/^#([0-9a-f]{3})$/i.test(value)) {
    const [, c] = /^#([0-9a-f]{3})$/i.exec(value) ?? []
    if (c) {
      value = `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}`
    }
  }
  return /^#([0-9a-f]{6})$/i.test(value) ? value.toLowerCase() : fallback
}

export function hexToHsl(hex: string, fallback: string): HslValue {
  const value = normalizeHex(hex, fallback).replace('#', '')
  const r = parseInt(value.substring(0, 2), 16) / 255
  const g = parseInt(value.substring(2, 4), 16) / 255
  const b = parseInt(value.substring(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      default:
        h = (r - g) / d + 4
        break
    }
    h /= 6
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  }
}

export function hslToString(hsl: HslValue): string {
  return `${hsl.h} ${hsl.s}% ${hsl.l}%`
}

export function adjustLightness(hsl: HslValue, delta: number): HslValue {
  return {
    ...hsl,
    l: Math.max(0, Math.min(100, hsl.l + Math.round(delta * 100))),
  }
}

/**
 * Converts HSL string "H S% L%" to hex "#rrggbb".
 * Used by meta theme-color to derive hex from the current surface background.
 */
export function hslStringToHex(hsl: string): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return '#f2f2f2'
  const h = parseFloat(parts[0])
  const s = parseFloat(parts[1].replace('%', '')) / 100
  const l = parseFloat(parts[2].replace('%', '')) / 100
  if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return '#f2f2f2'

  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0,
    g = 0,
    b = 0
  if (h < 60) {
    r = c; g = x; b = 0
  } else if (h < 120) {
    r = x; g = c; b = 0
  } else if (h < 180) {
    r = 0; g = c; b = x
  } else if (h < 240) {
    r = 0; g = x; b = c
  } else if (h < 300) {
    r = x; g = 0; b = c
  } else {
    r = c; g = 0; b = x
  }
  const toHex = (v: number) => {
    const clamped = Math.max(0, Math.min(255, Math.round((v + m) * 255)))
    return clamped.toString(16).padStart(2, '0')
  }
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/**
 * Converts HSL string "H S% L%" to OKLCH string "oklch(L C H)" for consistent perceived tone.
 * Uses sRGB → linear → XYZ(D65) → Oklab → Oklch. Returns fallback oklch for neutral gray on parse error.
 */
export function hslToOklchString(hsl: string): string {
  const parts = hsl.trim().split(/\s+/)
  if (parts.length !== 3) return 'oklch(0.965 0.004 264)'
  const h = parseFloat(parts[0])
  const s = parseFloat(parts[1].replace('%', '')) / 100
  const l = parseFloat(parts[2].replace('%', '')) / 100
  if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return 'oklch(0.965 0.004 264)'

  // HSL to RGB (0–1)
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0,
    g = 0,
    b = 0
  if (h < 60) {
    r = c
    g = x
    b = 0
  } else if (h < 120) {
    r = x
    g = c
    b = 0
  } else if (h < 180) {
    r = 0
    g = c
    b = x
  } else if (h < 240) {
    r = 0
    g = x
    b = c
  } else if (h < 300) {
    r = x
    g = 0
    b = c
  } else {
    r = c
    g = 0
    b = x
  }
  r = Math.max(0, Math.min(1, r + m))
  g = Math.max(0, Math.min(1, g + m))
  b = Math.max(0, Math.min(1, b + m))

  // sRGB to linear
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
  r = lin(r)
  g = lin(g)
  b = lin(b)

  // Linear sRGB to LMS (Oklab uses sRGB→LMS, not XYZ→LMS)
  const L_lms = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
  const M_lms = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
  const S_lms = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
  const l_ = Math.cbrt(L_lms)
  const m_ = Math.cbrt(M_lms)
  const s_ = Math.cbrt(S_lms)
  // LMS to Oklab
  const L = 0.2104542553 * l_ + 0.793617785 * m_ + 0.0040720468 * s_
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_
  const b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_

  // Oklab to Oklch: C and H
  const C = Math.sqrt(a * a + b_ * b_)
  let H = (Math.atan2(b_, a) * 180) / Math.PI
  if (H < 0) H += 360

  return `oklch(${L.toFixed(4)} ${C.toFixed(4)} ${H.toFixed(2)})`
}
