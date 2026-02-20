import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { AccountSheet } from '@/components/AccountSheet'
import { useTranslation } from '@/hooks/useTranslation'

export function ArticlePageHeader({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  return (
    <>
      <div className="h-14 sm:h-16" />
      <header className="fixed top-0 left-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="h-5 hidden sm:block" />
            <span className="text-base font-semibold truncate text-foreground">
              {t('article.pageTitle')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <AccountSheet />
          </div>
        </div>
      </header>
    </>
  )
}
