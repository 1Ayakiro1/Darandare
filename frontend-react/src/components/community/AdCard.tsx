/**
 * Native ad card for feed integration.
 * Looks like a regular article/discussion card but with a small "Реклама" badge.
 * Records impressions and clicks via the ads API.
 */
import { Megaphone, ArrowSquareOut } from '@phosphor-icons/react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { recordAdImpression } from '@/api/ads'
import type { FeedAd } from '@/types/ad'
import { useEffect, useRef } from 'react'
import { useTranslation } from '@/hooks/useTranslation'

interface AdCardProps {
  ad: FeedAd
  context?: 'feed' | 'home'
}

export function AdCard({ ad, context = 'feed' }: AdCardProps) {
  const { t } = useTranslation()
  const cardRef = useRef<HTMLDivElement>(null)
  const impressionRecorded = useRef(false)

  // Record impression when card becomes visible
  useEffect(() => {
    if (impressionRecorded.current) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !impressionRecorded.current) {
          impressionRecorded.current = true
          recordAdImpression(ad.id, context)
          observer.disconnect()
        }
      },
      { threshold: 0.5 }
    )

    if (cardRef.current) {
      observer.observe(cardRef.current)
    }

    return () => observer.disconnect()
  }, [ad.id, context])

  const handleClick = () => {
    // Record click
    recordAdImpression(ad.id, context, true)

    // Navigate to ad link
    if (ad.linkUrl) {
      window.open(ad.linkUrl, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <Card
      ref={cardRef}
      className="group cursor-pointer border border-border/60 bg-surface-subtle transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
      onClick={handleClick}
    >
      {ad.imageUrl && (
        <div className="w-full overflow-hidden rounded-t-[var(--radius-lg)]">
          <img
            src={ad.imageUrl}
            alt=""
            className="w-full h-32 object-cover"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        </div>
      )}
      <CardContent className="p-4">
        <div className="flex gap-3">
          {!ad.imageUrl && (
            <div className="shrink-0 w-12 h-12 rounded-md overflow-hidden bg-primary/5 flex items-center justify-center">
              <Megaphone className="h-5 w-5 text-primary" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="secondary" className="text-[10px] gap-1 bg-primary/10 text-primary">
                <Megaphone className="h-3 w-3" />
                {t('settings.advertising.adBadge')}
              </Badge>
              <span className="text-[10px] text-muted-foreground">{ad.advertiserName}</span>
            </div>
            <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary">
              {ad.title}
            </h3>
            {ad.content && (
              <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{ad.content}</p>
            )}
            {ad.linkUrl && (() => {
              try {
                const hostname = new URL(ad.linkUrl).hostname
                return (
                  <div className="flex items-center gap-1 mt-2 text-xs text-primary/70">
                    <ArrowSquareOut size={12} />
                    <span className="truncate max-w-[200px]">{hostname}</span>
                  </div>
                )
              } catch { return null }
            })()}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
