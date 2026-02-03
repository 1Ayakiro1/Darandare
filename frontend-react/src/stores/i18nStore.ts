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

const DEFAULT_LANGUAGE: Language = 'en'

export const useI18nStore = create<I18nState>()(
  persist(
    (set) => ({
      language: DEFAULT_LANGUAGE,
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
          // Получаем сохраненный язык
          const stored = localStorage.getItem('aetheris-i18n')
          if (stored) {
            try {
              const parsed = JSON.parse(stored)
              if (parsed.state?.language && (parsed.state.language === 'ru' || parsed.state.language === 'en')) {
                document.documentElement.lang = parsed.state.language
                // Zustand persist автоматически восстановит состояние, поэтому здесь не нужно set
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
          // Устанавливаем язык в store (persist сохранит его автоматически)
          set({ language: detectedLang })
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

