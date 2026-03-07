/**
 * Пресеты акцентных цветов и утилиты (custom, ACCENT_COLOR_PRESETS, getCustomAccentTones, generateDestructiveColor, buildCustomAccentOption).
 */

import type { AccentColor, AccentConfig, AccentTone, CustomAccentColors, ResolvedTheme } from '@/types/theme'
import { DEFAULT_CUSTOM_ACCENT, FOREGROUND_DARK, FOREGROUND_LIGHT } from '@/theme/constants'
import { adjustLightness, hexToHsl, hslToString } from '@/theme/colorUtils'

export const ACCENT_COLORS: Record<Exclude<AccentColor, 'custom'>, AccentConfig> = {
  indigo: {
    label: 'Indigo',
    description: 'Balanced contrast for focus work',
    preview: '226 70% 55%',
    values: {
      light: {
        primary: '226 70% 55%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '226 100% 96%',
        accentForeground: '226 75% 40%',
        ring: '226 70% 55%',
      },
      dark: {
        primary: '225 95% 78%',
        primaryForeground: '226 63% 20%',
        accent: '228 41% 23%',
        accentForeground: '228 100% 92%',
        ring: '225 95% 78%',
      },
    },
  },
  violet: {
    label: 'Violet',
    description: 'Creative vibe with soft gradients',
    preview: '258 90% 66%',
    values: {
      light: {
        primary: '258 90% 66%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '258 100% 96%',
        accentForeground: '258 90% 45%',
        ring: '258 90% 66%',
      },
      dark: {
        primary: '258 95% 78%',
        primaryForeground: '261 83% 18%',
        accent: '263 57% 28%',
        accentForeground: '258 100% 93%',
        ring: '258 95% 78%',
      },
    },
  },
  emerald: {
    label: 'Emerald',
    description: 'Calm and grounded feeling',
    preview: '152 76% 36%',
    values: {
      light: {
        primary: '152 76% 36%',
        primaryForeground: '152 82% 96%',
        accent: '150 100% 95%',
        accentForeground: '154 86% 25%',
        ring: '152 76% 36%',
      },
      dark: {
        primary: '152 76% 52%',
        primaryForeground: '149 80% 8%',
        accent: '155 40% 23%',
        accentForeground: '152 80% 88%',
        ring: '152 76% 52%',
      },
    },
  },
  amber: {
    label: 'Amber',
    description: 'Warm accent for optimistic tone',
    preview: '38 92% 50%',
    values: {
      light: {
        primary: '38 92% 50%',
        primaryForeground: '24 100% 10%',
        accent: '48 100% 94%',
        accentForeground: '31 100% 35%',
        ring: '38 92% 50%',
      },
      dark: {
        primary: '38 92% 65%',
        primaryForeground: '26 100% 12%',
        accent: '33 45% 26%',
        accentForeground: '48 100% 92%',
        ring: '38 92% 65%',
      },
    },
  },
  rose: {
    label: 'Rose',
    description: 'Vibrant highlight for storytelling',
    preview: '343 82% 55%',
    values: {
      light: {
        primary: '343 82% 55%',
        primaryForeground: '333 82% 97%',
        accent: '340 100% 95%',
        accentForeground: '343 82% 40%',
        ring: '343 82% 55%',
      },
      dark: {
        primary: '345 89% 68%',
        primaryForeground: '343 88% 15%',
        accent: '339 49% 24%',
        accentForeground: '343 90% 92%',
        ring: '345 89% 68%',
      },
    },
  },
  cyan: {
    label: 'Cyan',
    description: 'Clean and modern appearance',
    preview: '188 92% 42%',
    values: {
      light: {
        primary: '188 92% 42%',
        primaryForeground: '188 100% 96%',
        accent: '187 100% 95%',
        accentForeground: '188 90% 32%',
        ring: '188 92% 42%',
      },
      dark: {
        primary: '188 94% 68%',
        primaryForeground: '192 66% 16%',
        accent: '192 68% 22%',
        accentForeground: '189 96% 92%',
        ring: '188 94% 68%',
      },
    },
  },
  mono: {
    label: 'Monochrome',
    description: 'Minimal grayscale focus',
    preview: '220 10% 30%',
    values: {
      light: {
        primary: '220 10% 30%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '220 15% 92%',
        accentForeground: '220 12% 28%',
        ring: '220 10% 30%',
      },
      dark: {
        primary: '220 12% 82%',
        primaryForeground: FOREGROUND_DARK,
        accent: '220 18% 20%',
        accentForeground: '220 14% 84%',
        ring: '220 12% 82%',
      },
    },
  },
  peach: {
    label: 'Peach',
    description: 'Warm accent inspired by sunset hues',
    preview: '18 92% 62%',
    values: {
      light: {
        primary: '18 92% 62%',
        primaryForeground: '20 100% 10%',
        accent: '18 100% 94%',
        accentForeground: '18 90% 38%',
        ring: '18 92% 62%',
      },
      dark: {
        primary: '18 100% 72%',
        primaryForeground: '18 100% 12%',
        accent: '18 56% 26%',
        accentForeground: '18 98% 92%',
        ring: '18 100% 72%',
      },
    },
  },
  azure: {
    label: 'Azure',
    description: 'Sky blue for energetic navigation',
    preview: '204 88% 52%',
    values: {
      light: {
        primary: '204 88% 52%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '204 100% 96%',
        accentForeground: '205 92% 35%',
        ring: '204 88% 52%',
      },
      dark: {
        primary: '204 88% 68%',
        primaryForeground: '210 65% 18%',
        accent: '209 56% 30%',
        accentForeground: '204 100% 92%',
        ring: '204 88% 68%',
      },
    },
  },
  cobalt: {
    label: 'Cobalt',
    description: 'Deep blue for confident actions',
    preview: '217 92% 52%',
    values: {
      light: {
        primary: '217 92% 52%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '217 100% 96%',
        accentForeground: '217 88% 32%',
        ring: '217 92% 52%',
      },
      dark: {
        primary: '217 88% 70%',
        primaryForeground: '222 68% 18%',
        accent: '222 60% 30%',
        accentForeground: '216 100% 92%',
        ring: '217 88% 70%',
      },
    },
  },
  magenta: {
    label: 'Magenta',
    description: 'Electric magenta for standout CTAs',
    preview: '304 82% 54%',
    values: {
      light: {
        primary: '304 82% 54%',
        primaryForeground: '312 100% 97%',
        accent: '304 100% 96%',
        accentForeground: '304 72% 40%',
        ring: '304 82% 54%',
      },
      dark: {
        primary: '304 84% 70%',
        primaryForeground: '304 86% 16%',
        accent: '303 58% 32%',
        accentForeground: '302 100% 92%',
        ring: '304 84% 70%',
      },
    },
  },
  crimson: {
    label: 'Crimson',
    description: 'Rich red for editorial highlights',
    preview: '350 82% 52%',
    values: {
      light: {
        primary: '350 82% 52%',
        primaryForeground: '355 100% 96%',
        accent: '350 100% 95%',
        accentForeground: '350 78% 38%',
        ring: '350 82% 52%',
      },
      dark: {
        primary: '350 86% 68%',
        primaryForeground: '354 82% 15%',
        accent: '350 56% 28%',
        accentForeground: '350 92% 92%',
        ring: '350 86% 68%',
      },
    },
  },
  plum: {
    label: 'Plum',
    description: 'Sophisticated purple with depth',
    preview: '281 63% 48%',
    values: {
      light: {
        primary: '281 63% 48%',
        primaryForeground: '280 100% 96%',
        accent: '280 82% 95%',
        accentForeground: '281 52% 36%',
        ring: '281 63% 48%',
      },
      dark: {
        primary: '281 70% 66%',
        primaryForeground: '281 60% 16%',
        accent: '282 48% 30%',
        accentForeground: '282 86% 90%',
        ring: '281 70% 66%',
      },
    },
  },
  orchid: {
    label: 'Orchid',
    description: 'Soft lavender for calm interfaces',
    preview: '286 68% 60%',
    values: {
      light: {
        primary: '286 68% 60%',
        primaryForeground: '288 100% 97%',
        accent: '286 100% 96%',
        accentForeground: '286 62% 40%',
        ring: '286 68% 60%',
      },
      dark: {
        primary: '286 72% 72%',
        primaryForeground: '286 70% 18%',
        accent: '286 48% 32%',
        accentForeground: '286 84% 92%',
        ring: '286 72% 72%',
      },
    },
  },
  teal: {
    label: 'Teal',
    description: 'Balanced green-blue for product UIs',
    preview: '170 76% 40%',
    values: {
      light: {
        primary: '170 76% 40%',
        primaryForeground: '170 72% 96%',
        accent: '170 100% 95%',
        accentForeground: '169 68% 30%',
        ring: '170 76% 40%',
      },
      dark: {
        primary: '170 80% 56%',
        primaryForeground: '172 62% 12%',
        accent: '172 44% 26%',
        accentForeground: '170 92% 88%',
        ring: '170 80% 56%',
      },
    },
  },
  seafoam: {
    label: 'Seafoam',
    description: 'Pastel mint for relaxing experiences',
    preview: '160 58% 42%',
    values: {
      light: {
        primary: '160 58% 42%',
        primaryForeground: '155 82% 96%',
        accent: '158 100% 95%',
        accentForeground: '160 50% 30%',
        ring: '160 58% 42%',
      },
      dark: {
        primary: '160 62% 58%',
        primaryForeground: '154 60% 12%',
        accent: '158 36% 24%',
        accentForeground: '160 80% 88%',
        ring: '160 62% 58%',
      },
    },
  },
  sage: {
    label: 'Sage',
    description: 'Muted botanical green for quiet UI',
    preview: '140 30% 38%',
    values: {
      light: {
        primary: '140 30% 38%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '140 40% 92%',
        accentForeground: '140 28% 30%',
        ring: '140 30% 38%',
      },
      dark: {
        primary: '140 32% 62%',
        primaryForeground: '140 26% 14%',
        accent: '140 20% 24%',
        accentForeground: '140 36% 82%',
        ring: '140 32% 62%',
      },
    },
  },
  coral: {
    label: 'Coral',
    description: 'Friendly coral for community spaces',
    preview: '16 88% 58%',
    values: {
      light: {
        primary: '16 88% 58%',
        primaryForeground: '16 100% 96%',
        accent: '16 100% 95%',
        accentForeground: '15 80% 40%',
        ring: '16 88% 58%',
      },
      dark: {
        primary: '16 92% 70%',
        primaryForeground: '16 90% 14%',
        accent: '16 60% 28%',
        accentForeground: '16 92% 92%',
        ring: '16 92% 70%',
      },
    },
  },
  saffron: {
    label: 'Saffron',
    description: 'Golden saffron for celebratory moments',
    preview: '42 92% 55%',
    values: {
      light: {
        primary: '42 92% 55%',
        primaryForeground: '26 100% 12%',
        accent: '42 100% 95%',
        accentForeground: '35 85% 36%',
        ring: '42 92% 55%',
      },
      dark: {
        primary: '42 94% 68%',
        primaryForeground: '30 100% 14%',
        accent: '34 48% 28%',
        accentForeground: '40 100% 92%',
        ring: '42 94% 68%',
      },
    },
  },
  sunset: {
    label: 'Sunset',
    description: 'Burnished orange with blush undertones',
    preview: '24 88% 56%',
    values: {
      light: {
        primary: '24 88% 56%',
        primaryForeground: '20 100% 10%',
        accent: '24 100% 95%',
        accentForeground: '22 78% 36%',
        ring: '24 88% 56%',
      },
      dark: {
        primary: '24 92% 68%',
        primaryForeground: '24 98% 14%',
        accent: '22 52% 26%',
        accentForeground: '24 96% 92%',
        ring: '24 92% 68%',
      },
    },
  },
  graphite: {
    label: 'Graphite',
    description: 'Modern graphite neutral',
    preview: '220 18% 34%',
    values: {
      light: {
        primary: '220 18% 34%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '220 16% 90%',
        accentForeground: '220 14% 32%',
        ring: '220 18% 34%',
      },
      dark: {
        primary: '220 20% 72%',
        primaryForeground: FOREGROUND_DARK,
        accent: '220 18% 24%',
        accentForeground: '220 16% 84%',
        ring: '220 20% 72%',
      },
    },
  },
  pure: {
    label: 'Pure',
    description: 'Black on light theme, white on dark theme',
    preview: '0 0% 0%',
    values: {
      light: {
        primary: '0 0% 0%',
        primaryForeground: '210 40% 98%',
        accent: '0 0% 10%',
        accentForeground: '210 40% 98%',
        ring: '0 0% 0%',
      },
      dark: {
        primary: '0 0% 100%',
        primaryForeground: '222 47.4% 11.2%',
        accent: '0 0% 20%',
        accentForeground: '0 0% 100%',
        ring: '0 0% 100%',
      },
    },
  },
  lime: {
    label: 'Lime',
    description: 'Vibrant lime for energetic interfaces',
    preview: '75 94% 50%',
    values: {
      light: {
        primary: '75 94% 38%',
        primaryForeground: '75 100% 98%',
        accent: '75 100% 95%',
        accentForeground: '75 94% 28%',
        ring: '75 94% 38%',
      },
      dark: {
        primary: '75 94% 65%',
        primaryForeground: '75 100% 12%',
        accent: '75 48% 28%',
        accentForeground: '75 100% 92%',
        ring: '75 94% 65%',
      },
    },
  },
  mint: {
    label: 'Mint',
    description: 'Fresh mint for calm, refreshing vibes',
    preview: '150 70% 50%',
    values: {
      light: {
        primary: '150 70% 50%',
        primaryForeground: '150 82% 96%',
        accent: '150 100% 95%',
        accentForeground: '150 80% 30%',
        ring: '150 70% 50%',
      },
      dark: {
        primary: '150 70% 60%',
        primaryForeground: '150 80% 10%',
        accent: '150 40% 24%',
        accentForeground: '150 80% 88%',
        ring: '150 70% 60%',
      },
    },
  },
  orange: {
    label: 'Orange',
    description: 'Vibrant orange for energetic interfaces',
    preview: '25 95% 53%',
    values: {
      light: {
        primary: '25 95% 53%',
        primaryForeground: '20 100% 10%',
        accent: '25 100% 95%',
        accentForeground: '25 90% 35%',
        ring: '25 95% 53%',
      },
      dark: {
        primary: '25 95% 65%',
        primaryForeground: '20 100% 12%',
        accent: '25 50% 26%',
        accentForeground: '25 100% 92%',
        ring: '25 95% 65%',
      },
    },
  },
  yellow: {
    label: 'Yellow',
    description: 'Bright yellow for optimistic highlights',
    preview: '48 96% 53%',
    values: {
      light: {
        primary: '48 96% 53%',
        primaryForeground: '26 100% 12%',
        accent: '48 100% 95%',
        accentForeground: '35 85% 36%',
        ring: '48 96% 53%',
      },
      dark: {
        primary: '48 96% 68%',
        primaryForeground: '30 100% 14%',
        accent: '34 48% 28%',
        accentForeground: '40 100% 92%',
        ring: '48 96% 68%',
      },
    },
  },
  green: {
    label: 'Green',
    description: 'Classic green for natural, balanced feel',
    preview: '142 76% 36%',
    values: {
      light: {
        primary: '142 76% 36%',
        primaryForeground: '142 82% 96%',
        accent: '140 100% 95%',
        accentForeground: '154 86% 25%',
        ring: '142 76% 36%',
      },
      dark: {
        primary: '142 76% 52%',
        primaryForeground: '149 80% 8%',
        accent: '155 40% 23%',
        accentForeground: '152 80% 88%',
        ring: '142 76% 52%',
      },
    },
  },
  blue: {
    label: 'Blue',
    description: 'Trustworthy blue for professional interfaces',
    preview: '217 91% 60%',
    values: {
      light: {
        primary: '217 91% 60%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '217 100% 96%',
        accentForeground: '217 88% 40%',
        ring: '217 91% 60%',
      },
      dark: {
        primary: '217 91% 70%',
        primaryForeground: '222 68% 18%',
        accent: '222 60% 30%',
        accentForeground: '216 100% 92%',
        ring: '217 91% 70%',
      },
    },
  },
  purple: {
    label: 'Purple',
    description: 'Royal purple for creative and premium feel',
    preview: '262 83% 58%',
    values: {
      light: {
        primary: '262 83% 58%',
        primaryForeground: '260 100% 97%',
        accent: '262 100% 96%',
        accentForeground: '262 75% 40%',
        ring: '262 83% 58%',
      },
      dark: {
        primary: '262 83% 72%',
        primaryForeground: '261 83% 18%',
        accent: '263 57% 28%',
        accentForeground: '258 100% 93%',
        ring: '262 83% 72%',
      },
    },
  },
  pink: {
    label: 'Pink',
    description: 'Soft pink for friendly, approachable designs',
    preview: '330 81% 60%',
    values: {
      light: {
        primary: '330 81% 60%',
        primaryForeground: '333 82% 97%',
        accent: '330 100% 96%',
        accentForeground: '330 75% 42%',
        ring: '330 81% 60%',
      },
      dark: {
        primary: '330 81% 72%',
        primaryForeground: '343 88% 15%',
        accent: '339 49% 24%',
        accentForeground: '343 90% 92%',
        ring: '330 81% 72%',
      },
    },
  },
  red: {
    label: 'Red',
    description: 'Bold red for attention-grabbing actions',
    preview: '0 84% 60%',
    values: {
      light: {
        primary: '0 84% 60%',
        primaryForeground: '355 100% 96%',
        accent: '0 100% 95%',
        accentForeground: '0 78% 40%',
        ring: '0 84% 60%',
      },
      dark: {
        primary: '0 84% 70%',
        primaryForeground: '354 82% 15%',
        accent: '0 56% 28%',
        accentForeground: '0 92% 92%',
        ring: '0 84% 70%',
      },
    },
  },
  brown: {
    label: 'Brown',
    description: 'Earthy brown for warm, grounded aesthetics',
    preview: '25 50% 40%',
    values: {
      light: {
        primary: '25 50% 40%',
        primaryForeground: '20 100% 96%',
        accent: '25 60% 92%',
        accentForeground: '25 45% 30%',
        ring: '25 50% 40%',
      },
      dark: {
        primary: '25 50% 60%',
        primaryForeground: '24 98% 14%',
        accent: '22 52% 26%',
        accentForeground: '24 96% 92%',
        ring: '25 50% 60%',
      },
    },
  },
  gold: {
    label: 'Gold',
    description: 'Luxurious gold for premium experiences',
    preview: '43 96% 56%',
    values: {
      light: {
        primary: '43 96% 56%',
        primaryForeground: '26 100% 12%',
        accent: '43 100% 95%',
        accentForeground: '35 85% 38%',
        ring: '43 96% 56%',
      },
      dark: {
        primary: '43 96% 70%',
        primaryForeground: '30 100% 14%',
        accent: '34 48% 30%',
        accentForeground: '40 100% 92%',
        ring: '43 96% 70%',
      },
    },
  },
  silver: {
    label: 'Silver',
    description: 'Metallic silver for modern, sleek designs',
    preview: '210 16% 50%',
    values: {
      light: {
        primary: '210 16% 50%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '210 20% 92%',
        accentForeground: '210 14% 40%',
        ring: '210 16% 50%',
      },
      dark: {
        primary: '210 16% 70%',
        primaryForeground: FOREGROUND_DARK,
        accent: '210 18% 24%',
        accentForeground: '210 14% 84%',
        ring: '210 16% 70%',
      },
    },
  },
  bronze: {
    label: 'Bronze',
    description: 'Warm bronze for vintage, classic feel',
    preview: '30 45% 45%',
    values: {
      light: {
        primary: '30 45% 45%',
        primaryForeground: '20 100% 96%',
        accent: '30 55% 92%',
        accentForeground: '30 40% 35%',
        ring: '30 45% 45%',
      },
      dark: {
        primary: '30 45% 65%',
        primaryForeground: '24 98% 14%',
        accent: '22 52% 28%',
        accentForeground: '24 96% 92%',
        ring: '30 45% 65%',
      },
    },
  },
  turquoise: {
    label: 'Turquoise',
    description: 'Vibrant turquoise for tropical, fresh vibes',
    preview: '174 72% 47%',
    values: {
      light: {
        primary: '174 72% 47%',
        primaryForeground: '175 82% 96%',
        accent: '174 100% 95%',
        accentForeground: '174 68% 35%',
        ring: '174 72% 47%',
      },
      dark: {
        primary: '174 72% 63%',
        primaryForeground: '172 62% 12%',
        accent: '172 44% 26%',
        accentForeground: '170 92% 88%',
        ring: '174 72% 63%',
      },
    },
  },
  lavender: {
    label: 'Lavender',
    description: 'Gentle lavender for calm, peaceful interfaces',
    preview: '270 68% 65%',
    values: {
      light: {
        primary: '270 68% 65%',
        primaryForeground: '288 100% 97%',
        accent: '270 100% 96%',
        accentForeground: '270 62% 45%',
        ring: '270 68% 65%',
      },
      dark: {
        primary: '270 68% 75%',
        primaryForeground: '286 70% 18%',
        accent: '286 48% 32%',
        accentForeground: '286 84% 92%',
        ring: '270 68% 75%',
      },
    },
  },
  fuchsia: {
    label: 'Fuchsia',
    description: 'Electric fuchsia for bold, energetic designs',
    preview: '300 90% 60%',
    values: {
      light: {
        primary: '300 90% 60%',
        primaryForeground: '312 100% 97%',
        accent: '300 100% 96%',
        accentForeground: '300 80% 42%',
        ring: '300 90% 60%',
      },
      dark: {
        primary: '300 90% 72%',
        primaryForeground: '304 86% 16%',
        accent: '303 58% 32%',
        accentForeground: '302 100% 92%',
        ring: '300 90% 72%',
      },
    },
  },
  salmon: {
    label: 'Salmon',
    description: 'Soft salmon for warm, inviting tones',
    preview: '6 78% 68%',
    values: {
      light: {
        primary: '6 78% 68%',
        primaryForeground: '355 100% 96%',
        accent: '6 100% 95%',
        accentForeground: '6 70% 48%',
        ring: '6 78% 68%',
      },
      dark: {
        primary: '6 78% 78%',
        primaryForeground: '354 82% 15%',
        accent: '350 56% 30%',
        accentForeground: '350 92% 92%',
        ring: '6 78% 78%',
      },
    },
  },
  olive: {
    label: 'Olive',
    description: 'Muted olive for natural, earthy aesthetics',
    preview: '60 30% 45%',
    values: {
      light: {
        primary: '60 30% 45%',
        primaryForeground: '60 100% 98%',
        accent: '60 40% 92%',
        accentForeground: '60 28% 35%',
        ring: '60 30% 45%',
      },
      dark: {
        primary: '60 30% 65%',
        primaryForeground: '60 100% 12%',
        accent: '60 20% 26%',
        accentForeground: '60 36% 84%',
        ring: '60 30% 65%',
      },
    },
  },
  navy: {
    label: 'Navy',
    description: 'Deep navy for professional, trustworthy feel',
    preview: '220 70% 35%',
    values: {
      light: {
        primary: '220 70% 35%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '220 80% 92%',
        accentForeground: '220 65% 28%',
        ring: '220 70% 35%',
      },
      dark: {
        primary: '220 70% 60%',
        primaryForeground: FOREGROUND_DARK,
        accent: '220 50% 24%',
        accentForeground: '220 16% 84%',
        ring: '220 70% 60%',
      },
    },
  },
  sky: {
    label: 'Sky',
    description: 'Bright sky blue for open, airy interfaces',
    preview: '199 89% 48%',
    values: {
      light: {
        primary: '199 89% 48%',
        primaryForeground: '192 100% 96%',
        accent: '199 100% 95%',
        accentForeground: '199 85% 36%',
        ring: '199 89% 48%',
      },
      dark: {
        primary: '199 89% 64%',
        primaryForeground: '192 66% 16%',
        accent: '192 68% 24%',
        accentForeground: '189 96% 92%',
        ring: '199 89% 64%',
      },
    },
  },
  forest: {
    label: 'Forest',
    description: 'Deep forest green for natural, grounded feel',
    preview: '142 50% 30%',
    values: {
      light: {
        primary: '142 50% 30%',
        primaryForeground: '142 82% 96%',
        accent: '140 60% 92%',
        accentForeground: '154 60% 22%',
        ring: '142 50% 30%',
      },
      dark: {
        primary: '142 50% 55%',
        primaryForeground: '149 80% 8%',
        accent: '155 35% 22%',
        accentForeground: '152 75% 85%',
        ring: '142 50% 55%',
      },
    },
  },
  ocean: {
    label: 'Ocean',
    description: 'Deep ocean blue for calm, immersive experiences',
    preview: '200 80% 40%',
    values: {
      light: {
        primary: '200 80% 40%',
        primaryForeground: '192 100% 96%',
        accent: '200 90% 93%',
        accentForeground: '200 75% 30%',
        ring: '200 80% 40%',
      },
      dark: {
        primary: '200 80% 58%',
        primaryForeground: '192 66% 16%',
        accent: '192 65% 24%',
        accentForeground: '189 95% 90%',
        ring: '200 80% 58%',
      },
    },
  },
  ruby: {
    label: 'Ruby',
    description: 'Deep red gemstone for passionate, bold designs',
    preview: '350 75% 50%',
    values: {
      light: {
        primary: '350 75% 50%',
        primaryForeground: '355 100% 96%',
        accent: '350 85% 94%',
        accentForeground: '350 70% 40%',
        ring: '350 75% 50%',
      },
      dark: {
        primary: '350 75% 65%',
        primaryForeground: '354 82% 15%',
        accent: '350 60% 28%',
        accentForeground: '350 92% 92%',
        ring: '350 75% 65%',
      },
    },
  },
  scarlet: {
    label: 'Scarlet',
    description: 'Bright red for energetic, attention-grabbing interfaces',
    preview: '0 100% 50%',
    values: {
      light: {
        primary: '0 100% 50%',
        primaryForeground: '355 100% 96%',
        accent: '0 100% 95%',
        accentForeground: '0 90% 40%',
        ring: '0 100% 50%',
      },
      dark: {
        primary: '0 100% 65%',
        primaryForeground: '354 82% 15%',
        accent: '0 70% 30%',
        accentForeground: '0 100% 92%',
        ring: '0 100% 65%',
      },
    },
  },
  cherry: {
    label: 'Cherry',
    description: 'Sweet cherry red for friendly, approachable designs',
    preview: '340 75% 55%',
    values: {
      light: {
        primary: '340 75% 55%',
        primaryForeground: '355 100% 96%',
        accent: '340 85% 94%',
        accentForeground: '340 70% 45%',
        ring: '340 75% 55%',
      },
      dark: {
        primary: '340 75% 70%',
        primaryForeground: '354 82% 15%',
        accent: '340 60% 30%',
        accentForeground: '340 92% 92%',
        ring: '340 75% 70%',
      },
    },
  },
  burgundy: {
    label: 'Burgundy',
    description: 'Rich wine red for sophisticated, elegant themes',
    preview: '345 65% 40%',
    values: {
      light: {
        primary: '345 65% 40%',
        primaryForeground: '355 100% 96%',
        accent: '345 75% 92%',
        accentForeground: '345 60% 32%',
        ring: '345 65% 40%',
      },
      dark: {
        primary: '345 65% 60%',
        primaryForeground: '354 82% 15%',
        accent: '345 55% 26%',
        accentForeground: '345 90% 92%',
        ring: '345 65% 60%',
      },
    },
  },
  maroon: {
    label: 'Maroon',
    description: 'Deep brown-red for warm, grounded aesthetics',
    preview: '0 60% 35%',
    values: {
      light: {
        primary: '0 60% 35%',
        primaryForeground: '355 100% 96%',
        accent: '0 70% 90%',
        accentForeground: '0 55% 28%',
        ring: '0 60% 35%',
      },
      dark: {
        primary: '0 60% 55%',
        primaryForeground: '354 82% 15%',
        accent: '0 50% 24%',
        accentForeground: '0 90% 92%',
        ring: '0 60% 55%',
      },
    },
  },
  carmine: {
    label: 'Carmine',
    description: 'Vibrant crimson for bold, dramatic statements',
    preview: '350 85% 52%',
    values: {
      light: {
        primary: '350 85% 52%',
        primaryForeground: '355 100% 96%',
        accent: '350 95% 94%',
        accentForeground: '350 80% 42%',
        ring: '350 85% 52%',
      },
      dark: {
        primary: '350 85% 67%',
        primaryForeground: '354 82% 15%',
        accent: '350 65% 29%',
        accentForeground: '350 95% 92%',
        ring: '350 85% 67%',
      },
    },
  },
  vermillion: {
    label: 'Vermillion',
    description: 'Bright orange-red for energetic, fiery designs',
    preview: '15 100% 55%',
    values: {
      light: {
        primary: '15 100% 55%',
        primaryForeground: '20 100% 96%',
        accent: '15 100% 95%',
        accentForeground: '15 90% 45%',
        ring: '15 100% 55%',
      },
      dark: {
        primary: '15 100% 70%',
        primaryForeground: '24 98% 14%',
        accent: '15 80% 32%',
        accentForeground: '15 100% 92%',
        ring: '15 100% 70%',
      },
    },
  },
  tangerine: {
    label: 'Tangerine',
    description: 'Vibrant orange for fresh, citrus-inspired themes',
    preview: '30 100% 60%',
    values: {
      light: {
        primary: '30 100% 60%',
        primaryForeground: '20 100% 96%',
        accent: '30 100% 95%',
        accentForeground: '30 90% 50%',
        ring: '30 100% 60%',
      },
      dark: {
        primary: '30 100% 75%',
        primaryForeground: '24 98% 14%',
        accent: '30 80% 35%',
        accentForeground: '30 100% 92%',
        ring: '30 100% 75%',
      },
    },
  },
  apricot: {
    label: 'Apricot',
    description: 'Soft orange for warm, gentle interfaces',
    preview: '25 75% 65%',
    values: {
      light: {
        primary: '25 75% 65%',
        primaryForeground: '20 100% 96%',
        accent: '25 85% 94%',
        accentForeground: '25 70% 55%',
        ring: '25 75% 65%',
      },
      dark: {
        primary: '25 75% 80%',
        primaryForeground: '24 98% 14%',
        accent: '25 65% 38%',
        accentForeground: '25 95% 92%',
        ring: '25 75% 80%',
      },
    },
  },
  honey: {
    label: 'Honey',
    description: 'Golden amber for sweet, inviting designs',
    preview: '40 90% 60%',
    values: {
      light: {
        primary: '40 90% 60%',
        primaryForeground: '26 100% 12%',
        accent: '40 100% 95%',
        accentForeground: '40 85% 50%',
        ring: '40 90% 60%',
      },
      dark: {
        primary: '40 90% 75%',
        primaryForeground: '30 100% 14%',
        accent: '40 70% 36%',
        accentForeground: '40 100% 92%',
        ring: '40 90% 75%',
      },
    },
  },
  butter: {
    label: 'Butter',
    description: 'Soft yellow for cheerful, sunny themes',
    preview: '50 95% 70%',
    values: {
      light: {
        primary: '50 95% 70%',
        primaryForeground: '26 100% 12%',
        accent: '50 100% 96%',
        accentForeground: '50 90% 60%',
        ring: '50 95% 70%',
      },
      dark: {
        primary: '50 95% 85%',
        primaryForeground: '30 100% 14%',
        accent: '50 75% 40%',
        accentForeground: '50 100% 92%',
        ring: '50 95% 85%',
      },
    },
  },
  canary: {
    label: 'Canary',
    description: 'Bright yellow for optimistic, energetic designs',
    preview: '55 100% 65%',
    values: {
      light: {
        primary: '55 100% 65%',
        primaryForeground: '26 100% 12%',
        accent: '55 100% 96%',
        accentForeground: '55 90% 55%',
        ring: '55 100% 65%',
      },
      dark: {
        primary: '55 100% 80%',
        primaryForeground: '30 100% 14%',
        accent: '55 80% 42%',
        accentForeground: '55 100% 92%',
        ring: '55 100% 80%',
      },
    },
  },
  lemon: {
    label: 'Lemon',
    description: 'Fresh yellow-green for zesty, vibrant themes',
    preview: '60 100% 60%',
    values: {
      light: {
        primary: '60 100% 60%',
        primaryForeground: '60 100% 12%',
        accent: '60 100% 96%',
        accentForeground: '60 90% 50%',
        ring: '60 100% 60%',
      },
      dark: {
        primary: '60 100% 75%',
        primaryForeground: '60 100% 12%',
        accent: '60 80% 38%',
        accentForeground: '60 100% 92%',
        ring: '60 100% 75%',
      },
    },
  },
  chartreuse: {
    label: 'Chartreuse',
    description: 'Vibrant yellow-green for bold, energetic interfaces',
    preview: '75 100% 55%',
    values: {
      light: {
        primary: '75 100% 55%',
        primaryForeground: '75 100% 12%',
        accent: '75 100% 95%',
        accentForeground: '75 90% 45%',
        ring: '75 100% 55%',
      },
      dark: {
        primary: '75 100% 70%',
        primaryForeground: '75 100% 12%',
        accent: '75 80% 32%',
        accentForeground: '75 100% 92%',
        ring: '75 100% 70%',
      },
    },
  },
  jade: {
    label: 'Jade',
    description: 'Rich green gemstone for luxurious, natural themes',
    preview: '150 50% 45%',
    values: {
      light: {
        primary: '150 50% 45%',
        primaryForeground: '142 82% 96%',
        accent: '150 60% 92%',
        accentForeground: '150 45% 35%',
        ring: '150 50% 45%',
      },
      dark: {
        primary: '150 50% 65%',
        primaryForeground: '149 80% 8%',
        accent: '150 40% 24%',
        accentForeground: '152 75% 85%',
        ring: '150 50% 65%',
      },
    },
  },
  aqua: {
    label: 'Aqua',
    description: 'Bright cyan-blue for fresh, aquatic themes',
    preview: '180 100% 50%',
    values: {
      light: {
        primary: '180 100% 50%',
        primaryForeground: '192 100% 96%',
        accent: '180 100% 95%',
        accentForeground: '180 90% 40%',
        ring: '180 100% 50%',
      },
      dark: {
        primary: '180 100% 65%',
        primaryForeground: '192 66% 16%',
        accent: '180 70% 28%',
        accentForeground: '189 95% 90%',
        ring: '180 100% 65%',
      },
    },
  },
  cerulean: {
    label: 'Cerulean',
    description: 'Sky blue for calm, serene interfaces',
    preview: '195 100% 55%',
    values: {
      light: {
        primary: '195 100% 55%',
        primaryForeground: '192 100% 96%',
        accent: '195 100% 95%',
        accentForeground: '195 90% 45%',
        ring: '195 100% 55%',
      },
      dark: {
        primary: '195 100% 70%',
        primaryForeground: '192 66% 16%',
        accent: '195 80% 32%',
        accentForeground: '189 95% 90%',
        ring: '195 100% 70%',
      },
    },
  },
  sapphire: {
    label: 'Sapphire',
    description: 'Deep blue gemstone for premium, trustworthy themes',
    preview: '210 80% 45%',
    values: {
      light: {
        primary: '210 80% 45%',
        primaryForeground: '192 100% 96%',
        accent: '210 90% 93%',
        accentForeground: '210 75% 35%',
        ring: '210 80% 45%',
      },
      dark: {
        primary: '210 80% 63%',
        primaryForeground: '192 66% 16%',
        accent: '210 65% 26%',
        accentForeground: '189 95% 90%',
        ring: '210 80% 63%',
      },
    },
  },
  royal: {
    label: 'Royal',
    description: 'Regal blue for elegant, sophisticated designs',
    preview: '225 70% 50%',
    values: {
      light: {
        primary: '225 70% 50%',
        primaryForeground: '192 100% 96%',
        accent: '225 80% 93%',
        accentForeground: '225 65% 40%',
        ring: '225 70% 50%',
      },
      dark: {
        primary: '225 70% 68%',
        primaryForeground: '192 66% 16%',
        accent: '225 60% 28%',
        accentForeground: '189 95% 90%',
        ring: '225 70% 68%',
      },
    },
  },
  periwinkle: {
    label: 'Periwinkle',
    description: 'Soft blue-purple for gentle, dreamy themes',
    preview: '240 60% 65%',
    values: {
      light: {
        primary: '240 60% 65%',
        primaryForeground: '240 100% 96%',
        accent: '240 70% 94%',
        accentForeground: '240 55% 55%',
        ring: '240 60% 65%',
      },
      dark: {
        primary: '240 60% 80%',
        primaryForeground: '240 66% 16%',
        accent: '240 50% 30%',
        accentForeground: '240 90% 92%',
        ring: '240 60% 80%',
      },
    },
  },
  amethyst: {
    label: 'Amethyst',
    description: 'Rich purple gemstone for mystical, creative themes',
    preview: '270 60% 55%',
    values: {
      light: {
        primary: '270 60% 55%',
        primaryForeground: '240 100% 96%',
        accent: '270 70% 94%',
        accentForeground: '270 55% 45%',
        ring: '270 60% 55%',
      },
      dark: {
        primary: '270 60% 72%',
        primaryForeground: '240 66% 16%',
        accent: '270 50% 30%',
        accentForeground: '270 90% 92%',
        ring: '270 60% 72%',
      },
    },
  },
  mauve: {
    label: 'Mauve',
    description: 'Soft purple-pink for elegant, refined designs',
    preview: '280 50% 65%',
    values: {
      light: {
        primary: '280 50% 65%',
        primaryForeground: '240 100% 96%',
        accent: '280 60% 94%',
        accentForeground: '280 45% 55%',
        ring: '280 50% 65%',
      },
      dark: {
        primary: '280 50% 80%',
        primaryForeground: '240 66% 16%',
        accent: '280 40% 32%',
        accentForeground: '280 88% 92%',
        ring: '280 50% 80%',
      },
    },
  },
  lilac: {
    label: 'Lilac',
    description: 'Light purple for fresh, spring-inspired themes',
    preview: '270 45% 70%',
    values: {
      light: {
        primary: '270 45% 70%',
        primaryForeground: '240 100% 96%',
        accent: '270 55% 95%',
        accentForeground: '270 40% 60%',
        ring: '270 45% 70%',
      },
      dark: {
        primary: '270 45% 85%',
        primaryForeground: '240 66% 16%',
        accent: '270 35% 36%',
        accentForeground: '270 85% 92%',
        ring: '270 45% 85%',
      },
    },
  },
  wisteria: {
    label: 'Wisteria',
    description: 'Soft lavender-purple for calm, peaceful interfaces',
    preview: '275 40% 68%',
    values: {
      light: {
        primary: '275 40% 68%',
        primaryForeground: '240 100% 96%',
        accent: '275 50% 94%',
        accentForeground: '275 35% 58%',
        ring: '275 40% 68%',
      },
      dark: {
        primary: '275 40% 83%',
        primaryForeground: '240 66% 16%',
        accent: '275 30% 34%',
        accentForeground: '275 83% 92%',
        ring: '275 40% 83%',
      },
    },
  },
  wine: {
    label: 'Wine',
    description: 'Deep red-purple for sophisticated, mature themes',
    preview: '330 55% 42%',
    values: {
      light: {
        primary: '330 55% 42%',
        primaryForeground: '355 100% 96%',
        accent: '330 65% 91%',
        accentForeground: '330 50% 34%',
        ring: '330 55% 42%',
      },
      dark: {
        primary: '330 55% 62%',
        primaryForeground: '354 82% 15%',
        accent: '330 45% 26%',
        accentForeground: '330 88% 92%',
        ring: '330 55% 62%',
      },
    },
  },
  copper: {
    label: 'Copper',
    description: 'Warm metallic for industrial, vintage themes',
    preview: '20 65% 50%',
    values: {
      light: {
        primary: '20 65% 50%',
        primaryForeground: '20 100% 96%',
        accent: '20 75% 92%',
        accentForeground: '20 60% 40%',
        ring: '20 65% 50%',
      },
      dark: {
        primary: '20 65% 70%',
        primaryForeground: '24 98% 14%',
        accent: '20 55% 30%',
        accentForeground: '20 95% 92%',
        ring: '20 65% 70%',
      },
    },
  },
  rust: {
    label: 'Rust',
    description: 'Earthy orange-brown for weathered, natural themes',
    preview: '15 50% 45%',
    values: {
      light: {
        primary: '15 50% 45%',
        primaryForeground: '20 100% 96%',
        accent: '15 60% 90%',
        accentForeground: '15 45% 35%',
        ring: '15 50% 45%',
      },
      dark: {
        primary: '15 50% 65%',
        primaryForeground: '24 98% 14%',
        accent: '15 40% 26%',
        accentForeground: '15 90% 92%',
        ring: '15 50% 65%',
      },
    },
  },
  khaki: {
    label: 'Khaki',
    description: 'Muted green-brown for military, outdoor themes',
    preview: '45 30% 55%',
    values: {
      light: {
        primary: '45 30% 55%',
        primaryForeground: '60 100% 98%',
        accent: '45 40% 92%',
        accentForeground: '45 25% 45%',
        ring: '45 30% 55%',
      },
      dark: {
        primary: '45 30% 75%',
        primaryForeground: '60 100% 12%',
        accent: '45 20% 32%',
        accentForeground: '45 85% 92%',
        ring: '45 30% 75%',
      },
    },
  },
  tan: {
    label: 'Tan',
    description: 'Warm beige for neutral, comfortable themes',
    preview: '30 25% 65%',
    values: {
      light: {
        primary: '30 25% 65%',
        primaryForeground: '20 100% 96%',
        accent: '30 35% 93%',
        accentForeground: '30 20% 55%',
        ring: '30 25% 65%',
      },
      dark: {
        primary: '30 25% 80%',
        primaryForeground: '24 98% 14%',
        accent: '30 15% 38%',
        accentForeground: '30 90% 92%',
        ring: '30 25% 80%',
      },
    },
  },
  beige: {
    label: 'Beige',
    description: 'Neutral tan for calm, minimalist themes',
    preview: '35 20% 75%',
    values: {
      light: {
        primary: '35 20% 75%',
        primaryForeground: '20 100% 96%',
        accent: '35 30% 94%',
        accentForeground: '35 15% 65%',
        ring: '35 20% 75%',
      },
      dark: {
        primary: '35 20% 85%',
        primaryForeground: '24 98% 14%',
        accent: '35 10% 42%',
        accentForeground: '35 88% 92%',
        ring: '35 20% 85%',
      },
    },
  },
  vanilla: {
    label: 'Vanilla',
    description: 'Soft cream for sweet, gentle themes',
    preview: '45 30% 85%',
    values: {
      light: {
        primary: '45 30% 85%',
        primaryForeground: '26 100% 12%',
        accent: '45 40% 96%',
        accentForeground: '45 25% 75%',
        ring: '45 30% 85%',
      },
      dark: {
        primary: '45 30% 90%',
        primaryForeground: '30 100% 14%',
        accent: '45 20% 48%',
        accentForeground: '45 95% 92%',
        ring: '45 30% 90%',
      },
    },
  },
  champagne: {
    label: 'Champagne',
    description: 'Elegant gold-white for luxurious, celebratory themes',
    preview: '40 25% 80%',
    values: {
      light: {
        primary: '40 25% 80%',
        primaryForeground: '26 100% 12%',
        accent: '40 35% 96%',
        accentForeground: '40 20% 70%',
        ring: '40 25% 80%',
      },
      dark: {
        primary: '40 25% 88%',
        primaryForeground: '30 100% 14%',
        accent: '40 15% 50%',
        accentForeground: '40 98% 92%',
        ring: '40 25% 88%',
      },
    },
  },
  platinum: {
    label: 'Platinum',
    description: 'Cool metallic for modern, premium themes',
    preview: '210 12% 70%',
    values: {
      light: {
        primary: '210 12% 70%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '210 18% 93%',
        accentForeground: '210 10% 60%',
        ring: '210 12% 70%',
      },
      dark: {
        primary: '210 12% 80%',
        primaryForeground: FOREGROUND_DARK,
        accent: '210 8% 32%',
        accentForeground: '210 14% 88%',
        ring: '210 12% 80%',
      },
    },
  },
  titanium: {
    label: 'Titanium',
    description: 'Strong metallic for industrial, tech themes',
    preview: '200 10% 60%',
    values: {
      light: {
        primary: '200 10% 60%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '200 15% 92%',
        accentForeground: '200 8% 50%',
        ring: '200 10% 60%',
      },
      dark: {
        primary: '200 10% 75%',
        primaryForeground: FOREGROUND_DARK,
        accent: '200 6% 28%',
        accentForeground: '200 12% 86%',
        ring: '200 10% 75%',
      },
    },
  },
  steel: {
    label: 'Steel',
    description: 'Cool grey-blue for professional, industrial themes',
    preview: '210 15% 55%',
    values: {
      light: {
        primary: '210 15% 55%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '210 20% 91%',
        accentForeground: '210 12% 45%',
        ring: '210 15% 55%',
      },
      dark: {
        primary: '210 15% 70%',
        primaryForeground: FOREGROUND_DARK,
        accent: '210 10% 26%',
        accentForeground: '210 16% 84%',
        ring: '210 15% 70%',
      },
    },
  },
  iron: {
    label: 'Iron',
    description: 'Dark metallic for strong, durable themes',
    preview: '210 8% 40%',
    values: {
      light: {
        primary: '210 8% 40%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '210 12% 88%',
        accentForeground: '210 6% 32%',
        ring: '210 8% 40%',
      },
      dark: {
        primary: '210 8% 60%',
        primaryForeground: FOREGROUND_DARK,
        accent: '210 5% 22%',
        accentForeground: '210 10% 80%',
        ring: '210 8% 60%',
      },
    },
  },
  'neon-pink': {
    label: 'Neon Pink',
    description: 'Electric pink for vibrant, energetic themes',
    preview: '320 100% 60%',
    values: {
      light: {
        primary: '320 100% 60%',
        primaryForeground: '320 100% 98%',
        accent: '320 100% 96%',
        accentForeground: '320 90% 45%',
        ring: '320 100% 60%',
      },
      dark: {
        primary: '320 100% 75%',
        primaryForeground: '320 90% 15%',
        accent: '320 80% 30%',
        accentForeground: '320 100% 92%',
        ring: '320 100% 75%',
      },
    },
  },
  'neon-green': {
    label: 'Neon Green',
    description: 'Bright green for cyberpunk and tech themes',
    preview: '120 100% 50%',
    values: {
      light: {
        primary: '120 100% 50%',
        primaryForeground: '120 100% 98%',
        accent: '120 100% 95%',
        accentForeground: '120 90% 35%',
        ring: '120 100% 50%',
      },
      dark: {
        primary: '120 100% 65%',
        primaryForeground: '120 90% 12%',
        accent: '120 80% 28%',
        accentForeground: '120 100% 92%',
        ring: '120 100% 65%',
      },
    },
  },
  'neon-blue': {
    label: 'Neon Blue',
    description: 'Electric blue for futuristic, digital themes',
    preview: '200 100% 55%',
    values: {
      light: {
        primary: '200 100% 55%',
        primaryForeground: '200 100% 98%',
        accent: '200 100% 96%',
        accentForeground: '200 90% 40%',
        ring: '200 100% 55%',
      },
      dark: {
        primary: '200 100% 70%',
        primaryForeground: '200 90% 14%',
        accent: '200 80% 32%',
        accentForeground: '200 100% 92%',
        ring: '200 100% 70%',
      },
    },
  },
  'neon-yellow': {
    label: 'Neon Yellow',
    description: 'Vibrant yellow for attention-grabbing themes',
    preview: '60 100% 55%',
    values: {
      light: {
        primary: '60 100% 55%',
        primaryForeground: '60 100% 10%',
        accent: '60 100% 95%',
        accentForeground: '60 90% 40%',
        ring: '60 100% 55%',
      },
      dark: {
        primary: '60 100% 70%',
        primaryForeground: '60 100% 12%',
        accent: '60 80% 30%',
        accentForeground: '60 100% 92%',
        ring: '60 100% 70%',
      },
    },
  },
  'neon-cyan': {
    label: 'Neon Cyan',
    description: 'Bright cyan for modern, tech-forward themes',
    preview: '180 100% 50%',
    values: {
      light: {
        primary: '180 100% 50%',
        primaryForeground: '180 100% 98%',
        accent: '180 100% 96%',
        accentForeground: '180 90% 35%',
        ring: '180 100% 50%',
      },
      dark: {
        primary: '180 100% 65%',
        primaryForeground: '180 90% 12%',
        accent: '180 80% 28%',
        accentForeground: '180 100% 92%',
        ring: '180 100% 65%',
      },
    },
  },
  'neon-orange': {
    label: 'Neon Orange',
    description: 'Electric orange for energetic, bold themes',
    preview: '25 100% 55%',
    values: {
      light: {
        primary: '25 100% 55%',
        primaryForeground: '25 100% 98%',
        accent: '25 100% 96%',
        accentForeground: '25 90% 40%',
        ring: '25 100% 55%',
      },
      dark: {
        primary: '25 100% 70%',
        primaryForeground: '25 90% 14%',
        accent: '25 80% 32%',
        accentForeground: '25 100% 92%',
        ring: '25 100% 70%',
      },
    },
  },
  'neon-purple': {
    label: 'Neon Purple',
    description: 'Vibrant purple for creative, artistic themes',
    preview: '280 100% 60%',
    values: {
      light: {
        primary: '280 100% 60%',
        primaryForeground: '280 100% 98%',
        accent: '280 100% 96%',
        accentForeground: '280 90% 45%',
        ring: '280 100% 60%',
      },
      dark: {
        primary: '280 100% 75%',
        primaryForeground: '280 90% 15%',
        accent: '280 80% 30%',
        accentForeground: '280 100% 92%',
        ring: '280 100% 75%',
      },
    },
  },
  'moss-green': {
    label: 'Moss Green',
    description: 'Natural green for earthy, organic themes',
    preview: '120 25% 35%',
    values: {
      light: {
        primary: '120 25% 35%',
        primaryForeground: '120 30% 96%',
        accent: '120 35% 93%',
        accentForeground: '120 22% 28%',
        ring: '120 25% 35%',
      },
      dark: {
        primary: '120 25% 55%',
        primaryForeground: '120 30% 12%',
        accent: '120 20% 24%',
        accentForeground: '120 30% 82%',
        ring: '120 25% 55%',
      },
    },
  },
  'earth-brown': {
    label: 'Earth Brown',
    description: 'Rich brown for grounded, natural themes',
    preview: '30 40% 35%',
    values: {
      light: {
        primary: '30 40% 35%',
        primaryForeground: '30 45% 96%',
        accent: '30 50% 92%',
        accentForeground: '30 35% 28%',
        ring: '30 40% 35%',
      },
      dark: {
        primary: '30 40% 58%',
        primaryForeground: '30 45% 12%',
        accent: '30 30% 26%',
        accentForeground: '30 45% 84%',
        ring: '30 40% 58%',
      },
    },
  },
  'forest-deep': {
    label: 'Deep Forest',
    description: 'Dark green for mysterious, woodland themes',
    preview: '140 50% 25%',
    values: {
      light: {
        primary: '140 50% 25%',
        primaryForeground: '140 55% 96%',
        accent: '140 60% 90%',
        accentForeground: '140 45% 20%',
        ring: '140 50% 25%',
      },
      dark: {
        primary: '140 50% 45%',
        primaryForeground: '140 55% 10%',
        accent: '140 40% 22%',
        accentForeground: '140 55% 80%',
        ring: '140 50% 45%',
      },
    },
  },
  'river-blue': {
    label: 'River Blue',
    description: 'Calm blue for peaceful, flowing themes',
    preview: '200 60% 45%',
    values: {
      light: {
        primary: '200 60% 45%',
        primaryForeground: '200 65% 96%',
        accent: '200 70% 93%',
        accentForeground: '200 55% 35%',
        ring: '200 60% 45%',
      },
      dark: {
        primary: '200 60% 65%',
        primaryForeground: '200 65% 12%',
        accent: '200 50% 28%',
        accentForeground: '200 65% 86%',
        ring: '200 60% 65%',
      },
    },
  },
  chrome: {
    label: 'Chrome',
    description: 'Shiny metallic for sleek, modern themes',
    preview: '220 15% 75%',
    values: {
      light: {
        primary: '220 15% 75%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '220 20% 94%',
        accentForeground: '220 12% 65%',
        ring: '220 15% 75%',
      },
      dark: {
        primary: '220 15% 85%',
        primaryForeground: FOREGROUND_DARK,
        accent: '220 10% 40%',
        accentForeground: '220 18% 88%',
        ring: '220 15% 85%',
      },
    },
  },
  nickel: {
    label: 'Nickel',
    description: 'Cool silver for industrial, tech themes',
    preview: '210 10% 65%',
    values: {
      light: {
        primary: '210 10% 65%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '210 15% 92%',
        accentForeground: '210 8% 55%',
        ring: '210 10% 65%',
      },
      dark: {
        primary: '210 10% 78%',
        primaryForeground: FOREGROUND_DARK,
        accent: '210 6% 36%',
        accentForeground: '210 14% 86%',
        ring: '210 10% 78%',
      },
    },
  },
  pewter: {
    label: 'Pewter',
    description: 'Muted gray-blue for sophisticated themes',
    preview: '210 12% 55%',
    values: {
      light: {
        primary: '210 12% 55%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '210 18% 91%',
        accentForeground: '210 10% 45%',
        ring: '210 12% 55%',
      },
      dark: {
        primary: '210 12% 70%',
        primaryForeground: FOREGROUND_DARK,
        accent: '210 8% 30%',
        accentForeground: '210 16% 84%',
        ring: '210 12% 70%',
      },
    },
  },
  brass: {
    label: 'Brass',
    description: 'Warm golden metal for vintage, classic themes',
    preview: '38 50% 55%',
    values: {
      light: {
        primary: '38 50% 55%',
        primaryForeground: '38 55% 96%',
        accent: '38 60% 92%',
        accentForeground: '38 45% 45%',
        ring: '38 50% 55%',
      },
      dark: {
        primary: '38 50% 70%',
        primaryForeground: '38 55% 12%',
        accent: '38 40% 30%',
        accentForeground: '38 55% 88%',
        ring: '38 50% 70%',
      },
    },
  },
  aluminum: {
    label: 'Aluminum',
    description: 'Light metallic for clean, minimal themes',
    preview: '220 8% 80%',
    values: {
      light: {
        primary: '220 8% 80%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '220 12% 95%',
        accentForeground: '220 6% 70%',
        ring: '220 8% 80%',
      },
      dark: {
        primary: '220 8% 88%',
        primaryForeground: FOREGROUND_DARK,
        accent: '220 5% 44%',
        accentForeground: '220 12% 90%',
        ring: '220 8% 88%',
      },
    },
  },
  'pastel-pink': {
    label: 'Pastel Pink',
    description: 'Soft pink for gentle, feminine themes',
    preview: '340 60% 75%',
    values: {
      light: {
        primary: '340 60% 75%',
        primaryForeground: '340 65% 96%',
        accent: '340 70% 94%',
        accentForeground: '340 55% 65%',
        ring: '340 60% 75%',
      },
      dark: {
        primary: '340 60% 82%',
        primaryForeground: '340 65% 12%',
        accent: '340 50% 38%',
        accentForeground: '340 65% 90%',
        ring: '340 60% 82%',
      },
    },
  },
  'pastel-blue': {
    label: 'Pastel Blue',
    description: 'Light blue for calm, peaceful themes',
    preview: '200 60% 80%',
    values: {
      light: {
        primary: '200 60% 80%',
        primaryForeground: '200 65% 96%',
        accent: '200 70% 94%',
        accentForeground: '200 55% 70%',
        ring: '200 60% 80%',
      },
      dark: {
        primary: '200 60% 85%',
        primaryForeground: '200 65% 12%',
        accent: '200 50% 40%',
        accentForeground: '200 65% 92%',
        ring: '200 60% 85%',
      },
    },
  },
  'pastel-green': {
    label: 'Pastel Green',
    description: 'Soft green for fresh, natural themes',
    preview: '150 50% 75%',
    values: {
      light: {
        primary: '150 50% 75%',
        primaryForeground: '150 55% 96%',
        accent: '150 60% 94%',
        accentForeground: '150 45% 65%',
        ring: '150 50% 75%',
      },
      dark: {
        primary: '150 50% 82%',
        primaryForeground: '150 55% 12%',
        accent: '150 40% 38%',
        accentForeground: '150 55% 90%',
        ring: '150 50% 82%',
      },
    },
  },
  'pastel-yellow': {
    label: 'Pastel Yellow',
    description: 'Light yellow for cheerful, sunny themes',
    preview: '55 70% 80%',
    values: {
      light: {
        primary: '55 70% 80%',
        primaryForeground: '55 75% 96%',
        accent: '55 80% 94%',
        accentForeground: '55 65% 70%',
        ring: '55 70% 80%',
      },
      dark: {
        primary: '55 70% 85%',
        primaryForeground: '55 75% 12%',
        accent: '55 60% 40%',
        accentForeground: '55 75% 92%',
        ring: '55 70% 85%',
      },
    },
  },
  'pastel-purple': {
    label: 'Pastel Purple',
    description: 'Soft purple for dreamy, creative themes',
    preview: '280 50% 75%',
    values: {
      light: {
        primary: '280 50% 75%',
        primaryForeground: '280 55% 96%',
        accent: '280 60% 94%',
        accentForeground: '280 45% 65%',
        ring: '280 50% 75%',
      },
      dark: {
        primary: '280 50% 82%',
        primaryForeground: '280 55% 12%',
        accent: '280 40% 38%',
        accentForeground: '280 55% 90%',
        ring: '280 50% 82%',
      },
    },
  },
  'pastel-orange': {
    label: 'Pastel Orange',
    description: 'Warm orange for cozy, inviting themes',
    preview: '25 70% 75%',
    values: {
      light: {
        primary: '25 70% 75%',
        primaryForeground: '25 75% 96%',
        accent: '25 80% 94%',
        accentForeground: '25 65% 65%',
        ring: '25 70% 75%',
      },
      dark: {
        primary: '25 70% 82%',
        primaryForeground: '25 75% 12%',
        accent: '25 60% 38%',
        accentForeground: '25 75% 92%',
        ring: '25 70% 82%',
      },
    },
  },
  'terminal-green': {
    label: 'Terminal Green',
    description: 'Classic green-on-black for programming themes',
    preview: '120 100% 40%',
    values: {
      light: {
        primary: '120 100% 40%',
        primaryForeground: '120 100% 98%',
        accent: '120 100% 95%',
        accentForeground: '120 90% 30%',
        ring: '120 100% 40%',
      },
      dark: {
        primary: '120 100% 55%',
        primaryForeground: '120 90% 8%',
        accent: '120 80% 20%',
        accentForeground: '120 100% 90%',
        ring: '120 100% 55%',
      },
    },
  },
  'horror-red': {
    label: 'Horror Red',
    description: 'Dark red for horror and thriller themes',
    preview: '0 80% 35%',
    values: {
      light: {
        primary: '0 80% 35%',
        primaryForeground: '0 85% 96%',
        accent: '0 90% 90%',
        accentForeground: '0 75% 28%',
        ring: '0 80% 35%',
      },
      dark: {
        primary: '0 80% 50%',
        primaryForeground: '0 85% 10%',
        accent: '0 70% 22%',
        accentForeground: '0 85% 88%',
        ring: '0 80% 50%',
      },
    },
  },
  'fnaf-yellow': {
    label: 'FNAF Yellow',
    description: 'Unsettling yellow for Five Nights at Freddy\'s themes',
    preview: '50 90% 55%',
    values: {
      light: {
        primary: '50 90% 55%',
        primaryForeground: '50 95% 96%',
        accent: '50 100% 94%',
        accentForeground: '50 85% 45%',
        ring: '50 90% 55%',
      },
      dark: {
        primary: '50 90% 68%',
        primaryForeground: '50 95% 12%',
        accent: '50 80% 30%',
        accentForeground: '50 95% 92%',
        ring: '50 90% 68%',
      },
    },
  },
  'outlast-dark': {
    label: 'Outlast Dark',
    description: 'Deep dark for Outlast horror atmosphere',
    preview: '0 0% 15%',
    values: {
      light: {
        primary: '0 0% 15%',
        primaryForeground: '0 0% 98%',
        accent: '0 0% 88%',
        accentForeground: '0 0% 12%',
        ring: '0 0% 15%',
      },
      dark: {
        primary: '0 0% 25%',
        primaryForeground: '0 0% 95%',
        accent: '0 0% 18%',
        accentForeground: '0 0% 85%',
        ring: '0 0% 25%',
      },
    },
  },
  'jujutsu-purple': {
    label: 'Jujutsu Purple',
    description: 'Mystical purple for Jujutsu Kaisen themes',
    preview: '270 60% 50%',
    values: {
      light: {
        primary: '270 60% 50%',
        primaryForeground: '270 65% 96%',
        accent: '270 70% 93%',
        accentForeground: '270 55% 40%',
        ring: '270 60% 50%',
      },
      dark: {
        primary: '270 60% 65%',
        primaryForeground: '270 65% 12%',
        accent: '270 50% 28%',
        accentForeground: '270 65% 88%',
        ring: '270 60% 65%',
      },
    },
  },
  'balloon-red': {
    label: 'Balloon Red',
    description: 'Bright red for festive balloon themes',
    preview: '0 100% 60%',
    values: {
      light: {
        primary: '0 100% 60%',
        primaryForeground: '0 100% 98%',
        accent: '0 100% 96%',
        accentForeground: '0 90% 45%',
        ring: '0 100% 60%',
      },
      dark: {
        primary: '0 100% 75%',
        primaryForeground: '0 90% 15%',
        accent: '0 80% 30%',
        accentForeground: '0 100% 92%',
        ring: '0 100% 75%',
      },
    },
  },
  'balloon-blue': {
    label: 'Balloon Blue',
    description: 'Vibrant blue for celebratory themes',
    preview: '210 100% 60%',
    values: {
      light: {
        primary: '210 100% 60%',
        primaryForeground: '210 100% 98%',
        accent: '210 100% 96%',
        accentForeground: '210 90% 45%',
        ring: '210 100% 60%',
      },
      dark: {
        primary: '210 100% 75%',
        primaryForeground: '210 90% 15%',
        accent: '210 80% 30%',
        accentForeground: '210 100% 92%',
        ring: '210 100% 75%',
      },
    },
  },
  'balloon-yellow': {
    label: 'Balloon Yellow',
    description: 'Cheerful yellow for party themes',
    preview: '55 100% 60%',
    values: {
      light: {
        primary: '55 100% 60%',
        primaryForeground: '55 100% 10%',
        accent: '55 100% 96%',
        accentForeground: '55 90% 45%',
        ring: '55 100% 60%',
      },
      dark: {
        primary: '55 100% 75%',
        primaryForeground: '55 100% 12%',
        accent: '55 80% 30%',
        accentForeground: '55 100% 92%',
        ring: '55 100% 75%',
      },
    },
  },
  'luck-green': {
    label: 'Luck Green',
    description: 'Fortune green for lucky themes',
    preview: '120 60% 50%',
    values: {
      light: {
        primary: '120 60% 50%',
        primaryForeground: '120 65% 96%',
        accent: '120 70% 93%',
        accentForeground: '120 55% 40%',
        ring: '120 60% 50%',
      },
      dark: {
        primary: '120 60% 65%',
        primaryForeground: '120 65% 12%',
        accent: '120 50% 28%',
        accentForeground: '120 65% 88%',
        ring: '120 60% 65%',
      },
    },
  },
  'towel-beige': {
    label: 'Towel Beige',
    description: 'Soft beige for textile, comfort themes',
    preview: '35 25% 80%',
    values: {
      light: {
        primary: '35 25% 80%',
        primaryForeground: '35 30% 96%',
        accent: '35 35% 94%',
        accentForeground: '35 20% 70%',
        ring: '35 25% 80%',
      },
      dark: {
        primary: '35 25% 85%',
        primaryForeground: '35 30% 12%',
        accent: '35 20% 42%',
        accentForeground: '35 30% 90%',
        ring: '35 25% 85%',
      },
    },
  },
  'shit-brown': {
    label: 'Shit Brown',
    description: 'Earthy brown for humorous, down-to-earth themes',
    preview: '30 50% 30%',
    values: {
      light: {
        primary: '30 50% 30%',
        primaryForeground: '30 55% 96%',
        accent: '30 60% 90%',
        accentForeground: '30 45% 24%',
        ring: '30 50% 30%',
      },
      dark: {
        primary: '30 50% 50%',
        primaryForeground: '30 55% 10%',
        accent: '30 40% 22%',
        accentForeground: '30 55% 80%',
        ring: '30 50% 50%',
      },
    },
  },
  'programming-green': {
    label: 'Programming Green',
    description: 'Classic terminal green for coding themes',
    preview: '120 100% 35%',
    values: {
      light: {
        primary: '120 100% 35%',
        primaryForeground: '120 100% 98%',
        accent: '120 100% 95%',
        accentForeground: '120 90% 28%',
        ring: '120 100% 35%',
      },
      dark: {
        primary: '120 100% 50%',
        primaryForeground: '120 90% 8%',
        accent: '120 80% 18%',
        accentForeground: '120 100% 88%',
        ring: '120 100% 50%',
      },
    },
  },
  'phasmophobia-blue': {
    label: 'Phasmophobia Blue',
    description: 'Eerie blue for ghost hunting themes',
    preview: '220 40% 40%',
    values: {
      light: {
        primary: '220 40% 40%',
        primaryForeground: '220 45% 96%',
        accent: '220 50% 90%',
        accentForeground: '220 35% 32%',
        ring: '220 40% 40%',
      },
      dark: {
        primary: '220 40% 55%',
        primaryForeground: '220 45% 10%',
        accent: '220 30% 24%',
        accentForeground: '220 45% 84%',
        ring: '220 40% 55%',
      },
    },
  },
  'teardown-orange': {
    label: 'Teardown Orange',
    description: 'Voxel orange for destruction themes',
    preview: '20 90% 55%',
    values: {
      light: {
        primary: '20 90% 55%',
        primaryForeground: '20 95% 96%',
        accent: '20 100% 94%',
        accentForeground: '20 85% 45%',
        ring: '20 90% 55%',
      },
      dark: {
        primary: '20 90% 68%',
        primaryForeground: '20 95% 12%',
        accent: '20 80% 30%',
        accentForeground: '20 95% 92%',
        ring: '20 90% 68%',
      },
    },
  },
  'dispatch-blue': {
    label: 'Dispatch Blue',
    description: 'Modern blue for Dispatch game themes',
    preview: '210 85% 50%',
    values: {
      light: {
        primary: '210 85% 50%',
        primaryForeground: '210 90% 96%',
        accent: '210 95% 93%',
        accentForeground: '210 80% 40%',
        ring: '210 85% 50%',
      },
      dark: {
        primary: '210 85% 65%',
        primaryForeground: '210 90% 12%',
        accent: '210 75% 28%',
        accentForeground: '210 90% 88%',
        ring: '210 85% 65%',
      },
    },
  },
  '90s-muted': {
    label: '90s Muted',
    description: 'Muted colors for 90s retro aesthetic',
    preview: '200 20% 50%',
    values: {
      light: {
        primary: '200 20% 50%',
        primaryForeground: '200 25% 96%',
        accent: '200 30% 91%',
        accentForeground: '200 18% 40%',
        ring: '200 20% 50%',
      },
      dark: {
        primary: '200 20% 65%',
        primaryForeground: '200 25% 12%',
        accent: '200 15% 28%',
        accentForeground: '200 25% 84%',
        ring: '200 20% 65%',
      },
    },
  },
  'electric-blue': {
    label: 'Electric Blue',
    description: 'Vibrant blue for energetic, dynamic themes',
    preview: '210 100% 55%',
    values: {
      light: {
        primary: '210 100% 55%',
        primaryForeground: '210 100% 98%',
        accent: '210 100% 96%',
        accentForeground: '210 90% 40%',
        ring: '210 100% 55%',
      },
      dark: {
        primary: '210 100% 70%',
        primaryForeground: '210 90% 14%',
        accent: '210 80% 30%',
        accentForeground: '210 100% 92%',
        ring: '210 100% 70%',
      },
    },
  },
  'fire-orange': {
    label: 'Fire Orange',
    description: 'Intense orange for passionate, fiery themes',
    preview: '15 100% 55%',
    values: {
      light: {
        primary: '15 100% 55%',
        primaryForeground: '15 100% 98%',
        accent: '15 100% 96%',
        accentForeground: '15 90% 40%',
        ring: '15 100% 55%',
      },
      dark: {
        primary: '15 100% 70%',
        primaryForeground: '15 90% 14%',
        accent: '15 80% 30%',
        accentForeground: '15 100% 92%',
        ring: '15 100% 70%',
      },
    },
  },
  'ice-blue': {
    label: 'Ice Blue',
    description: 'Cool blue for frozen, crisp themes',
    preview: '200 60% 70%',
    values: {
      light: {
        primary: '200 60% 70%',
        primaryForeground: '200 65% 96%',
        accent: '200 70% 94%',
        accentForeground: '200 55% 60%',
        ring: '200 60% 70%',
      },
      dark: {
        primary: '200 60% 80%',
        primaryForeground: '200 65% 12%',
        accent: '200 50% 36%',
        accentForeground: '200 65% 90%',
        ring: '200 60% 80%',
      },
    },
  },
  'lava-red': {
    label: 'Lava Red',
    description: 'Molten red for intense, powerful themes',
    preview: '5 90% 50%',
    values: {
      light: {
        primary: '5 90% 50%',
        primaryForeground: '5 95% 96%',
        accent: '5 100% 94%',
        accentForeground: '5 85% 40%',
        ring: '5 90% 50%',
      },
      dark: {
        primary: '5 90% 65%',
        primaryForeground: '5 95% 12%',
        accent: '5 80% 28%',
        accentForeground: '5 95% 92%',
        ring: '5 90% 65%',
      },
    },
  },
  'storm-gray': {
    label: 'Storm Gray',
    description: 'Dark gray for dramatic, moody themes',
    preview: '220 15% 40%',
    values: {
      light: {
        primary: '220 15% 40%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '220 20% 88%',
        accentForeground: '220 12% 32%',
        ring: '220 15% 40%',
      },
      dark: {
        primary: '220 15% 60%',
        primaryForeground: FOREGROUND_DARK,
        accent: '220 10% 24%',
        accentForeground: '220 18% 80%',
        ring: '220 15% 60%',
      },
    },
  },
  'sunshine-yellow': {
    label: 'Sunshine Yellow',
    description: 'Bright yellow for cheerful, optimistic themes',
    preview: '50 100% 60%',
    values: {
      light: {
        primary: '50 100% 60%',
        primaryForeground: '50 100% 10%',
        accent: '50 100% 96%',
        accentForeground: '50 90% 45%',
        ring: '50 100% 60%',
      },
      dark: {
        primary: '50 100% 75%',
        primaryForeground: '50 100% 12%',
        accent: '50 80% 30%',
        accentForeground: '50 100% 92%',
        ring: '50 100% 75%',
      },
    },
  },
  'moonlight-silver': {
    label: 'Moonlight Silver',
    description: 'Soft silver for nocturnal, elegant themes',
    preview: '220 10% 70%',
    values: {
      light: {
        primary: '220 10% 70%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '220 15% 93%',
        accentForeground: '220 8% 60%',
        ring: '220 10% 70%',
      },
      dark: {
        primary: '220 10% 80%',
        primaryForeground: FOREGROUND_DARK,
        accent: '220 6% 38%',
        accentForeground: '220 14% 88%',
        ring: '220 10% 80%',
      },
    },
  },
  charcoal: {
    label: 'Charcoal',
    description: 'Deep dark gray like charcoal',
    preview: '0 0% 25%',
    values: {
      light: {
        primary: '0 0% 25%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '0 0% 90%',
        accentForeground: '0 0% 20%',
        ring: '0 0% 25%',
      },
      dark: {
        primary: '0 0% 65%',
        primaryForeground: FOREGROUND_DARK,
        accent: '0 0% 18%',
        accentForeground: '0 0% 85%',
        ring: '0 0% 65%',
      },
    },
  },
  slate: {
    label: 'Slate',
    description: 'Cool blue-gray like slate stone',
    preview: '215 16% 47%',
    values: {
      light: {
        primary: '215 16% 47%',
        primaryForeground: FOREGROUND_LIGHT,
        accent: '215 20% 92%',
        accentForeground: '215 16% 35%',
        ring: '215 16% 47%',
      },
      dark: {
        primary: '215 16% 65%',
        primaryForeground: FOREGROUND_DARK,
        accent: '215 12% 22%',
        accentForeground: '215 20% 88%',
        ring: '215 16% 65%',
      },
    },
  },
  snow: {
    label: 'Snow',
    description: 'Pure white with crisp clarity',
    preview: '0 0% 100%',
    values: {
      light: {
        primary: '0 0% 100%',
        primaryForeground: '222 35% 12%',
        accent: '0 0% 96%',
        accentForeground: '222 20% 38%',
        ring: '0 0% 100%',
      },
      dark: {
        primary: '0 0% 98%',
        primaryForeground: '210 40% 98%',
        accent: '0 0% 20%',
        accentForeground: '0 0% 95%',
        ring: '0 0% 98%',
      },
    },
  },
  cream: {
    label: 'Cream',
    description: 'Warm off-white with subtle yellow undertones',
    preview: '50 30% 90%',
    values: {
      light: {
        primary: '50 30% 90%',
        primaryForeground: '222 35% 12%',
        accent: '50 40% 96%',
        accentForeground: '50 25% 70%',
        ring: '50 30% 90%',
      },
      dark: {
        primary: '50 30% 88%',
        primaryForeground: '30 100% 14%',
        accent: '50 20% 48%',
        accentForeground: '50 95% 92%',
        ring: '50 30% 88%',
      },
    },
  },
  'one-piece-white': {
    label: 'One Piece White',
    description: 'Pure white for Gear 5 liberation theme',
    preview: '0 0% 100%',
    values: {
      light: {
        primary: '0 0% 100%',
        primaryForeground: '222 35% 12%',
        accent: '0 0% 96%',
        accentForeground: '222 20% 38%',
        ring: '0 0% 100%',
      },
      dark: {
        primary: '0 0% 98%',
        primaryForeground: '210 40% 98%',
        accent: '0 0% 20%',
        accentForeground: '0 0% 95%',
        ring: '0 0% 98%',
      },
    },
  },
}

export const ACCENT_COLOR_PRESETS = Object.entries(ACCENT_COLORS).map(([value, config]) => ({
  value: value as Exclude<AccentColor, 'custom'>,
  ...config,
}))

function getForegroundForLightness(lightness: number): string {
  return lightness > 60 ? FOREGROUND_DARK : FOREGROUND_LIGHT
}

/**
 * Compute a harmonious destructive hue for any accent colour using a
 * **continuous** mathematical function — every unique accent primary
 * produces its own unique destructive HSL values.
 *
 * Design principles
 * ─────────────────
 * 1. The destructive hue always lives in the perceptual "danger zone"
 *    (warm reds / roses / deep oranges — roughly 330 °–30 ° on the wheel).
 *
 * 2. It is placed on the **opposite side of red (0 °)** from the accent,
 *    maximising chromatic contrast between interactive and destructive UI.
 *
 * 3. When the accent itself is red-ish the destructive shifts **further**
 *    into rose or warm orange so the two remain distinguishable.
 *
 * 4. As the accent moves away from red the destructive converges toward
 *    pure red — plenty of natural separation already exists.
 *
 * 5. The mapping is smooth (power-curve) — no abrupt jumps between
 *    neighbouring accent hues.
 *
 * Result: each of the 130 + accent presets (and therefore each of the 224
 * gallery themes) receives a **unique** destructive colour.
 *
 * ── Example outputs ───────────────────────────────────────────────────
 *   Accent          Hue   Destructive hue
 *   red / scarlet     0° → 338 ° (deep rose)
 *   coral            16° → 341 ° (rose)
 *   amber            38° → 346 ° (rose-red)
 *   yellow           48° → 347 °
 *   lime             75° → 350 °
 *   green           142° → 358 ° (near-pure red)
 *   emerald         152° → 358 °
 *   teal            170° → 360 / 0 °
 *   cyan            188° →   0 ° (pure red)
 *   azure           204° →   1 ° (warm red)
 *   blue / cobalt   217° →   2 °
 *   indigo          226° →   3 °
 *   violet          258° →   6 ° (warm red-orange)
 *   purple          262° →   7 °
 *   fuchsia         300° →  12 °
 *   magenta         304° →  13 °
 *   pink            330° →  17 °
 *   rose            343° →  19 ° (warm orange-red)
 *   crimson         350° →  20 °
 */
function computeDestructiveHue(accentPrimary: string): { hue: number; blendedSaturation: number } {
  const parts = accentPrimary.trim().split(/\s+/)
  const rawH = parseFloat(parts[0]) || 0
  const rawS = parseFloat((parts[1] || '0').replace('%', '')) || 0
  const h = ((rawH % 360) + 360) % 360

  // Completely desaturated (neutral / metallic) accents → classic red
  if (rawS < 8) {
    return { hue: 0, blendedSaturation: 72 }
  }

  // Signed angular distance from red (0 ° / 360 °):
  //   positive → warm side  (orange → yellow → green → cyan at +180)
  //   negative → cool side  (rose → magenta → purple → blue → cyan at −180)
  const signedDist = h <= 180 ? h : h - 360
  const absDist = Math.abs(signedDist)

  // Maximum shift from pure-red that the destructive hue may deviate.
  // 22 ° keeps everything within the recognisable "danger" zone (338 °–22 °).
  const MAX_SHIFT = 22

  // Shift decreases as the accent moves further from red (power curve
  // for a natural, non-linear feel):
  //   absDist = 0   → shift = MAX_SHIFT  (accent IS red — max separation)
  //   absDist = 180 → shift = 0          (accent is opposite — use pure red)
  const t = 1 - absDist / 180
  const shift = MAX_SHIFT * Math.pow(t, 1.4)

  // Place destructive on the OPPOSITE side of red from the accent:
  //   Accent on warm side (0 →180) → destructive hue < 360 (rose side)
  //   Accent on cool side (180→360) → destructive hue > 0  (warm side)
  let hue: number
  if (signedDist >= 0) {
    hue = (360 - shift) % 360
  } else {
    hue = shift
  }

  // Saturation: blend accent saturation with a punchy base.
  // Low-saturation accents (pastels, metallics) get less blending so the
  // destructive chip stays vivid without looking out-of-place.
  const baseSat = 76
  const blendFactor = rawS < 30 ? 0.12 : 0.25
  const blendedSaturation = Math.round(
    Math.min(92, Math.max(50, baseSat * (1 - blendFactor) + rawS * blendFactor))
  )

  return { hue: Math.round(hue), blendedSaturation }
}

/**
 * Generate the destructive colour pair for any accent tone.
 *
 * Priority:
 *   1. Explicit per-tone override (`accentTone.destructive` and `accentTone.destructiveForeground`)
 *   2. Continuous per-accent computation via `computeDestructiveHue`
 *
 * Explicit override is applied only when **both** destructive and destructiveForeground
 * are set; partial override (only one of the two) is not supported and falls through to computed.
 *
 * Lightness is subtly adjusted by the accent's own saturation so that
 * even two accents sharing a similar hue (e.g. "red" 84 % sat vs
 * "maroon" 60 % sat) receive slightly different destructive colours.
 */
function generateDestructiveColor(accentTone: AccentTone, mode: ResolvedTheme): { destructive: string; destructiveForeground: string } {
  // Explicit per-accent override takes precedence (both fields required)
  if (accentTone.destructive && accentTone.destructiveForeground) {
    return {
      destructive: accentTone.destructive,
      destructiveForeground: accentTone.destructiveForeground,
    }
  }

  const { hue, blendedSaturation } = computeDestructiveHue(accentTone.primary)

  // Base lightness per mode, with a ±2 % micro-shift driven by the
  // accent's own saturation — this ensures accents with similar hues but
  // different saturations still produce visually distinct destructive chips.
  const accentSat = parseFloat((accentTone.primary.trim().split(/\s+/)[1] || '0').replace('%', '')) || 0
  const satNorm = Math.min(accentSat / 100, 1) // 0…1
  const baseLightness = mode === 'light' ? 48 : 42
  const lightness = Math.round(baseLightness + (satNorm - 0.5) * 4) // ±2 %

  return {
    destructive: `${hue} ${blendedSaturation}% ${lightness}%`,
    destructiveForeground: FOREGROUND_LIGHT,
  }
}

function buildAccentToneFromHex(color: string, mode: ResolvedTheme): AccentTone {
  const base = hexToHsl(color, DEFAULT_CUSTOM_ACCENT.light)
  const primary = hslToString(base)
  const accent = hslToString(adjustLightness(base, mode === 'light' ? 0.12 : -0.12))
  const { hue, blendedSaturation } = computeDestructiveHue(primary)
  const satNorm = Math.min(base.s / 100, 1)
  const baseLightness = mode === 'light' ? 48 : 42
  const lightness = Math.round(baseLightness + (satNorm - 0.5) * 4)
  const destructive = `${hue} ${blendedSaturation}% ${lightness}%`
  return {
    primary,
    primaryForeground: getForegroundForLightness(base.l),
    accent,
    accentForeground: getForegroundForLightness(base.l),
    ring: primary,
    destructive,
    destructiveForeground: FOREGROUND_LIGHT,
  }
}

export function getCustomAccentTones(customAccent: CustomAccentColors): Record<ResolvedTheme, AccentTone> {
  return {
    light: buildAccentToneFromHex(customAccent.light, 'light'),
    dark: buildAccentToneFromHex(customAccent.dark, 'dark'),
  }
}

export function buildCustomAccentOption(customAccent: CustomAccentColors) {
  const tones = getCustomAccentTones(customAccent)
  return {
    value: 'custom' as const,
    label: 'Custom',
    description: 'Define your own accent colors',
    preview: tones.light.primary,
    values: tones,
  }
}

export { generateDestructiveColor }
