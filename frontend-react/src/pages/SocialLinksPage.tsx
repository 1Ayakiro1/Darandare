import { siDiscord, siTelegram, siBoosty, siYoutube } from 'simple-icons'
import { communityLinks } from '@/lib/community-links'

type CommunityKey = (typeof communityLinks)[number]['key']

const iconByKey: Record<CommunityKey, { path: string; title: string }> = {
  discord: siDiscord,
  telegram: siTelegram,
  boosty: siBoosty,
  youtube: siYoutube,
}

function BrandIcon({ icon }: { icon: { path: string; title: string } }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      className="block h-9 w-9 sm:h-10 sm:w-10 shrink-0"
      fill="currentColor"
      aria-hidden
    >
      <title>{icon.title}</title>
      <path d={icon.path} />
    </svg>
  )
}

export default function SocialLinksPage() {
  return (
    <div className="min-h-screen bg-background">
      <main
        id="main"
        className="container mx-auto max-w-xl px-4 sm:px-6 py-8 sm:py-10"
      >
        <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
          {communityLinks.map((link) => {
            const icon = iconByKey[link.key as CommunityKey]
            if (!icon) return null

            return (
              <a
                key={link.key}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-[96px] sm:w-[112px] min-h-[96px] flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none text-muted-foreground hover:text-foreground hover:bg-surface-hover/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                <BrandIcon icon={icon} />
                <span className="text-xs sm:text-sm font-medium text-foreground">
                  {link.label}
                </span>
              </a>
            )
          })}
        </div>
      </main>
    </div>
  )
}
