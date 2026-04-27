import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useTranslation } from '@/hooks/useTranslation'
import { useI18nStore } from '@/stores/i18nStore'

const sectionsWithItems = [2, 3, 6] as const
const sectionsWithClosing = [2, 3, 6] as const
const itemCounts: Record<number, number> = { 2: 2, 3: 2, 6: 3 }

export default function TermsOfServicePage() {
  const { t } = useTranslation()
  const language = useI18nStore((state) => state.language)
  const locale = language === 'ru' ? 'ru-RU' : 'en-US'

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-4xl px-4 py-8 sm:py-12">

        <Card className="border-0 shadow-none bg-surface-subtle">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">{t('legal.termsOfService.title')}</CardTitle>
            <p className="text-sm text-muted-foreground mt-2" suppressHydrationWarning>
              {t('legal.termsOfService.lastUpdated')}: {new Date().toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </CardHeader>
          <CardContent className="prose prose-sm dark:prose-invert max-w-none">
            <Separator className="my-6" />

            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
              const key = `legal.termsOfService.section${num}` as const
              const hasItems = sectionsWithItems.includes(num as 2 | 3 | 6)
              const hasClosing = sectionsWithClosing.includes(num as 2 | 3 | 6)
              const count = itemCounts[num] ?? 0

              return (
                <section key={num} className="space-y-4 mb-8">
                  <h2 className="text-2xl font-semibold">{t(`${key}.title`)}</h2>
                  <p className={`text-muted-foreground leading-relaxed${hasItems ? ' mb-4' : ''}`}>
                    {t(`${key}.content`)}
                  </p>
                  {hasItems && count > 0 && (
                    <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                      {Array.from({ length: count }, (_, i) => (
                        <li key={i}>{t(`${key}.item${i + 1}`)}</li>
                      ))}
                    </ul>
                  )}
                  {hasClosing && (
                    <p className="text-muted-foreground leading-relaxed mt-4">
                      {t(`${key}.closing`)}
                    </p>
                  )}
                </section>
              )
            })}

            <Separator className="my-6" />

            <div className="text-sm text-muted-foreground">
              <p>{t('legal.termsOfService.contact')}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
