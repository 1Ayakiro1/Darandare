import { useNavigate } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { Card } from '@/components/ui/card'
import { REALMS, setLastRealmSlug, type RealmSlug } from '@/lib/realms'
import { ArrowRight } from '@phosphor-icons/react'

export default function RealmPickerPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  const handleSelect = (slug: RealmSlug) => {
    setLastRealmSlug(slug)
    navigate(`/${slug}/community`)
  }

  return (
    <div className="min-h-0 flex flex-1 flex-col items-center justify-center p-4 sm:p-6 bg-background overflow-hidden">
      <h1 className="text-xl sm:text-2xl font-semibold text-foreground mb-1 text-center">
        {t('realmPicker.title')}
      </h1>
      <p className="text-muted-foreground mb-4 sm:mb-8 text-center text-sm sm:text-base">
        {t('realmPicker.subtitle')}
      </p>
      <div className="grid gap-3 sm:gap-4 w-full max-w-md grid-cols-1 sm:grid-cols-3">
        {REALMS.map((realm) => (
          <Card
            key={realm.slug}
            className="p-6 cursor-pointer transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => handleSelect(realm.slug)}
            tabIndex={0}
            role="button"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleSelect(realm.slug)
              }
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-foreground">
                {t(`realms.${realm.slug}`)}
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
