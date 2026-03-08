import { useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { PillsGroup } from '@/components/ui/pills-group'

/**
 * ID разделов правил. Заголовки и текст — в locales (rules.{id}.title, rules.{id}.body).
 * Чтобы добавить раздел: добавьте id в RULE_IDS и ключи rules.{id}.title, rules.{id}.body в ru.json/en.json.
 */
const RULE_IDS = ['general'] as const
type RuleId = (typeof RULE_IDS)[number]

export default function RulesPage() {
  const { t } = useTranslation()
  const [activeId, setActiveId] = useState<RuleId>(RULE_IDS[0] ?? 'general')
  const activeIdSafe = RULE_IDS.includes(activeId) ? activeId : RULE_IDS[0]
  const title = t(`rules.${activeIdSafe}.title`)
  const body = t(`rules.${activeIdSafe}.body`)

  const pillsOptions = RULE_IDS.map((id) => ({
    value: id,
    label: t(`rules.${id}.title`),
  }))

  return (
    <div className="min-h-screen bg-background">
      <main id="main" className="container mx-auto max-w-none w-full px-4 sm:px-6 py-4 sm:py-6">
        <div className="mb-4 sm:mb-6">
          <PillsGroup<RuleId>
            layoutId="rules-section-pill"
            align="start"
            value={activeId}
            onChange={(v) => setActiveId(v)}
            options={pillsOptions}
            noBottomMargin
          />
        </div>
        <section className="w-full min-w-0" aria-label={t('rules.sections')}>
          <article className="rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-4">{title}</h2>
            <div className="prose prose-sm dark:prose-invert max-w-none text-foreground">
              {body.split(/\n\n+/).map((paragraph, i) => (
                <p key={i} className="mb-3 last:mb-0">
                  {paragraph.split('\n').map((line, j) => (
                    <span key={j}>
                      {j > 0 && <br />}
                      {line}
                    </span>
                  ))}
                </p>
              ))}
            </div>
          </article>
        </section>
      </main>
    </div>
  )
}
