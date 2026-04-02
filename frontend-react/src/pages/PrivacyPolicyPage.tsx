import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useTranslation } from '@/hooks/useTranslation'
import { useI18nStore } from '@/stores/i18nStore'

export default function PrivacyPolicyPage() {
  const { t } = useTranslation()
  const language = useI18nStore((state) => state.language)
  const locale = language === 'ru' ? 'ru-RU' : 'en-US'

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-4xl px-4 py-8 sm:py-12">

        <Card className="border-0 shadow-none bg-surface-subtle">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">{t('legal.privacyPolicy.title')}</CardTitle>
            <p className="text-sm text-muted-foreground mt-2" suppressHydrationWarning>
              {t('legal.privacyPolicy.lastUpdated')}: {new Date().toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </CardHeader>
          <CardContent className="prose prose-sm dark:prose-invert max-w-none">
            <Separator className="my-6" />

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section1.title')}</h2>
              <p className="text-muted-foreground leading-relaxed">{t('legal.privacyPolicy.section1.content')}</p>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section2.title')}</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">{t('legal.privacyPolicy.section2.content')}</p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                <li>{t('legal.privacyPolicy.section2.item1')}</li>
                <li>{t('legal.privacyPolicy.section2.item2')}</li>
                <li>{t('legal.privacyPolicy.section2.item3')}</li>
                <li>{t('legal.privacyPolicy.section2.item4')}</li>
              </ul>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section3.title')}</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">{t('legal.privacyPolicy.section3.content')}</p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                <li>{t('legal.privacyPolicy.section3.item1')}</li>
                <li>{t('legal.privacyPolicy.section3.item2')}</li>
                <li>{t('legal.privacyPolicy.section3.item3')}</li>
                <li>{t('legal.privacyPolicy.section3.item4')}</li>
              </ul>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section4.title')}</h2>
              <p className="text-muted-foreground leading-relaxed">{t('legal.privacyPolicy.section4.content')}</p>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section5.title')}</h2>
              <p className="text-muted-foreground leading-relaxed">{t('legal.privacyPolicy.section5.content')}</p>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section6.title')}</h2>
              <p className="text-muted-foreground leading-relaxed">{t('legal.privacyPolicy.section6.content')}</p>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section7.title')}</h2>
              <p className="text-muted-foreground leading-relaxed">{t('legal.privacyPolicy.section7.content')}</p>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section8.title')}</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">{t('legal.privacyPolicy.section8.content')}</p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                <li>{t('legal.privacyPolicy.section8.item1')}</li>
                <li>{t('legal.privacyPolicy.section8.item2')}</li>
                <li>{t('legal.privacyPolicy.section8.item3')}</li>
                <li>{t('legal.privacyPolicy.section8.item4')}</li>
                <li>{t('legal.privacyPolicy.section8.item5')}</li>
                <li>{t('legal.privacyPolicy.section8.item6')}</li>
              </ul>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section9.title')}</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">{t('legal.privacyPolicy.section9.content')}</p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                <li>{t('legal.privacyPolicy.section9.item1')}</li>
                <li>{t('legal.privacyPolicy.section9.item2')}</li>
                <li>{t('legal.privacyPolicy.section9.item3')}</li>
                <li>{t('legal.privacyPolicy.section9.item4')}</li>
                <li>{t('legal.privacyPolicy.section9.item5')}</li>
                <li>{t('legal.privacyPolicy.section9.item6')}</li>
              </ul>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section10.title')}</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">{t('legal.privacyPolicy.section10.content')}</p>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                <li>{t('legal.privacyPolicy.section10.item1')}</li>
                <li>{t('legal.privacyPolicy.section10.item2')}</li>
                <li>{t('legal.privacyPolicy.section10.item3')}</li>
                <li>{t('legal.privacyPolicy.section10.item4')}</li>
              </ul>
            </section>

            <section className="space-y-4 mb-8">
              <h2 className="text-2xl font-semibold">{t('legal.privacyPolicy.section11.title')}</h2>
              <p className="text-muted-foreground leading-relaxed">{t('legal.privacyPolicy.section11.content')}</p>
            </section>

            <Separator className="my-6" />

            <div className="text-sm text-muted-foreground">
              <p>{t('legal.privacyPolicy.contact')}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

