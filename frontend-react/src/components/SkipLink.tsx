import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

/**
 * Ссылка «Перейти к основному содержимому» для доступности (a11y).
 * Скрыта по умолчанию, при фокусе (Tab) становится видимой.
 */
export function SkipLink() {
  const { t } = useTranslation()

  return (
    <a
      href="#main"
      className={cn(
        'sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[100]',
        'focus:block focus:h-auto focus:w-auto focus:overflow-visible focus:p-4 focus:whitespace-normal focus:border-0 focus:m-0 focus:[clip:auto]',
        'focus:rounded focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
      )}
    >
      {t('common.skipToMainContent')}
    </a>
  )
}
