/**
 * i18n Store
 *
 * Управление языком интерфейса и кэшем загруженных переводов (ru подгружается динамически).
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Language = 'ru' | 'en'

export type TranslationsMap = Record<string, unknown>

interface I18nState {
  language: Language
  /** Загруженные переводы для ru (en в бандле через useTranslation). */
  ruTranslations: TranslationsMap | null
  setLanguage: (language: Language) => void
  setRuTranslations: (data: TranslationsMap) => void
  initialize: () => void
}

function getStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  try {
    const raw = localStorage.getItem('aetheris-i18n')
    if (!raw) return 'en'
    const parsed = JSON.parse(raw)
    const lang = parsed?.state?.language
    if (lang === 'ru' || lang === 'en') return lang
  } catch {
    // ignore parse errors
  }
  return 'en'
}

// Use fixed initial so server and first client render match (avoids hydration mismatch).
// Persist will rehydrate after mount; initialize() applies stored/detected lang.
const INITIAL_LANGUAGE_FOR_HYDRATION: Language = 'en'

export const useI18nStore = create<I18nState>()(
  persist(
    (set) => ({
      language: INITIAL_LANGUAGE_FOR_HYDRATION,
      ruTranslations: null,

      setLanguage: (language: Language) => {
        set({ language })
        if (typeof document !== 'undefined') {
          document.documentElement.lang = language
        }
      },

      setRuTranslations: (data: TranslationsMap) => {
        set({ ruTranslations: data })
      },

      initialize: () => {
        if (typeof document !== 'undefined') {
          document.documentElement.lang = getStoredLanguage()
          // Получаем сохраненный язык
          const stored = localStorage.getItem('aetheris-i18n')
          if (stored) {
            try {
              const parsed = JSON.parse(stored)
              if (parsed.state?.language && (parsed.state.language === 'ru' || parsed.state.language === 'en')) {
                document.documentElement.lang = parsed.state.language
                maybePreloadRu()
                return
              }
            } catch {
              // Игнорируем ошибки парсинга
            }
          }
          
          // Если сохраненного языка нет, определяем язык из браузера
          const browserLang = navigator.language.toLowerCase()
          const detectedLang: Language = browserLang.startsWith('ru') ? 'ru' : 'en'
          document.documentElement.lang = detectedLang
          set({ language: detectedLang })
          maybePreloadRu()
        }
      },
    }),
    {
      name: 'aetheris-i18n',
      version: 1,
      partialize: (state) => ({ language: state.language }),
    }
  )
)

// Preload ru.json when stored language is ru (after persist rehydration or in initialize).
// Not at module load with getStoredLanguage() — would differ from server and break hydration.
function maybePreloadRu() {
  if (typeof window === 'undefined') return
  const lang = getStoredLanguage()
  if (lang === 'ru') {
    import('@/locales/ru.json').then((m) => {
      useI18nStore.getState().setRuTranslations(m.default as TranslationsMap)
    }).catch(() => {})
  }
}
if (typeof window !== 'undefined') {
  useI18nStore.persist.onFinishHydration(() => {
    maybePreloadRu()
  })
}

