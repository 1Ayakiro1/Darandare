/**
 * Realm switcher (IT | Science | Life) for app shell second panel.
 * Styled as nav: same surfaces, radius, typography as second-panel links.
 * Uses Link for navigation (URL as source of truth, a11y, open-in-new-tab).
 */
import { Link, useParams } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { REALMS, setLastRealmSlug, isValidRealmSlug, type RealmSlug } from '@/lib/realms'
import { cn } from '@/lib/utils'

const segmentBase =
  'flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-[var(--radius-md)] px-2 py-2.5 text-center text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export function RealmSwitcher() {
  const { t } = useTranslation()
  const { realm } = useParams<{ realm: string }>()
  const currentSlug: RealmSlug | null =
    realm && isValidRealmSlug(realm) ? realm : null

  return (
    <nav
      className="flex items-stretch gap-1"
      role="navigation"
      aria-label={t('realmPicker.title')}
    >
      {REALMS.map((r) => {
        const isActive = r.slug === currentSlug
        const to = `/${r.slug}/community`
        return (
          <Link
            key={r.slug}
            to={to}
            onClick={() => setLastRealmSlug(r.slug)}
            className={cn(
              segmentBase,
              isActive
                ? 'bg-surface-hover text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            {t(`realms.${r.slug}`)}
          </Link>
        )
      })}
    </nav>
  )
}
