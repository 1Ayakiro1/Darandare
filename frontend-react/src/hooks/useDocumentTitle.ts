import { useEffect } from 'react'

const DEFAULT_TITLE = 'Darandare'

/**
 * Устанавливает document.title при монтировании и восстанавливает предыдущий при размонтировании.
 * @param title - заголовок страницы (если пустой, используется DEFAULT_TITLE)
 */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title && title.trim() ? `${title.trim()} | ${DEFAULT_TITLE}` : DEFAULT_TITLE
    return () => {
      document.title = previousTitle
    }
  }, [title])
}
