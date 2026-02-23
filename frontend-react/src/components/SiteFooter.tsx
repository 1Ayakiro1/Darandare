/**
 * Landing-only footer. Layout like shadcn/dark footer: brand left, columns with headers, bottom bar.
 * Brand icons from simple-icons (Discord, Telegram, Boosty, YouTube).
 */
import { Link } from 'react-router'
import { siDiscord, siTelegram, siBoosty, siYoutube } from 'simple-icons'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { communityLinks } from '@/lib/community-links'

/** Render brand icon from simple-icons (Discord, Telegram) as inline SVG; currentColor for theme. */
function BrandIcon({ icon }: { icon: { path: string; title: string } }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      className="block h-5 w-5 shrink-0"
      fill="currentColor"
      aria-hidden
    >
      <title>{icon.title}</title>
      <path d={icon.path} />
    </svg>
  )
}

/** Platform: main entry points (no Explore/Networking/Courses/Developers in footer per request) */
const platformItems = [
  { path: '/community/articles', labelKey: 'header.community' as const },
  { path: '/pricing', labelKey: 'header.pricing' as const },
]

/** Resources: news, rules, help, feedback, trending, achievements */
const resourceItems = [
  { path: '/news', labelKey: 'header.news' as const },
  { path: '/rules', labelKey: 'header.rules' as const },
  { path: '/faq', labelKey: 'header.faq' as const },
  { path: '/help', labelKey: 'accountSheet.helpCenter' as const },
  { path: '/feedback', labelKey: 'accountSheet.feedback' as const },
  { path: '/trending', labelKey: 'footer.trending' as const },
  { path: '/achievements', labelKey: 'footer.achievements' as const },
]

const legalItems = [
  { path: '/legal/privacy', labelKey: 'footer.privacy' as const },
  { path: '/legal/terms', labelKey: 'footer.terms' as const },
]

const contactItems = [
  { key: 'discord' as const, href: communityLinks[0].href, brandIcon: siDiscord },
  { key: 'telegram' as const, href: communityLinks[1].href, brandIcon: siTelegram },
  { key: 'boosty' as const, href: 'https://boosty.to/aetheris', brandIcon: siBoosty },
  { key: 'youtube' as const, href: 'https://youtube.com/@aetheris', brandIcon: siYoutube },
]

function FooterLink({
  to,
  children,
  className,
  external,
}: {
  to: string
  children: React.ReactNode
  className?: string
  external?: boolean
}) {
  if (external || to.startsWith('http') || to.startsWith('mailto:')) {
    const isExternal = to.startsWith('http')
    return (
      <a
        href={to}
        {...(isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
        className={className}
      >
        {children}
      </a>
    )
  }
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  )
}

function Column({
  titleKey,
  children,
  className,
}: {
  titleKey: string
  children: React.ReactNode
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex flex-col', className)}>
      <h3 className="text-sm font-semibold text-foreground mb-4">
        {t(titleKey)}
      </h3>
      {children}
    </div>
  )
}

const linkClass =
  'text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[var(--radius-sm)] block py-1'

export function SiteFooter() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer
      className="border-t border-border/50 bg-background"
      role="contentinfo"
      aria-label={t('footer.navigation')}
    >
      <div className="container px-6 pt-12 pb-6 sm:pt-14 sm:pb-8 lg:pt-16 lg:pb-8">
        {/* Main grid: brand + 3 columns (Platform, Resources, Legal); contacts = icons in brand block */}
        <div className="grid grid-cols-1 gap-8 sm:gap-10 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr] lg:gap-12 items-start">
          {/* Brand block — logo aligned to top with column headings, then name and description */}
          <div className="flex flex-col gap-3 items-start w-full max-w-[13rem]">
            <Link
              to="/"
              className="text-base font-semibold text-foreground w-fit rounded-[var(--radius-md)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 hover:underline underline-offset-2"
              aria-label="Aetheris"
            >
              Aetheris
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('footer.description')}
            </p>
            <div className="flex items-center justify-start gap-3 self-start">
              {contactItems.map(({ key, href, brandIcon }) => (
                <FooterLink
                  key={key}
                  to={href}
                  external
                  className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[var(--radius-sm)] py-1 px-0"
                  aria-label={t(`footer.${key}`)}
                >
                  <BrandIcon icon={brandIcon} />
                </FooterLink>
              ))}
            </div>
          </div>

          {/* Platform */}
          <Column titleKey="footer.platform">
            <ul className="space-y-1">
              {platformItems.map(({ path, labelKey }) => (
                <li key={path}>
                  <FooterLink to={path} className={linkClass}>
                    {t(labelKey)}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </Column>

          {/* Resources */}
          <Column titleKey="footer.resources">
            <ul className="space-y-1">
              {resourceItems.map(({ path, labelKey }) => (
                <li key={path}>
                  <FooterLink to={path} className={linkClass}>
                    {t(labelKey)}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </Column>

          {/* Legal */}
          <Column titleKey="footer.legal">
            <ul className="space-y-1">
              {legalItems.map(({ path, labelKey }) => (
                <li key={path}>
                  <FooterLink to={path} className={linkClass}>
                    {t(labelKey)}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </Column>
        </div>

        {/* Bottom bar: copyright left, legal right (like screenshot 2) */}
        <div className="mt-10 pt-6 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>{t('footer.copyright', { year })}</span>
          <nav className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-1" aria-label={t('footer.legal')}>
            <FooterLink to="/legal/privacy" className="hover:text-foreground transition-colors">
              {t('footer.privacy')}
            </FooterLink>
            <FooterLink to="/legal/terms" className="hover:text-foreground transition-colors">
              {t('footer.terms')}
            </FooterLink>
          </nav>
        </div>
      </div>
    </footer>
  )
}
