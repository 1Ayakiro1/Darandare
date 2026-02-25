/**
 * Channel info body in Telegram style: banner, avatar, name, subscribers,
 * action buttons, link (slug), description, hubs, owner, leave/report.
 * Used inside ChannelInfoSheet and as right panel content in AppShell.
 */
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import type { Channel } from '@/types/channel'
import { Copy, Flag, LogOut } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'

export interface ChannelInfoContentProps {
  channel: Channel
  isOwner: boolean
  onOpenManage?: () => void
  /** When used in right panel, call to close panel before opening Manage sheet */
  onOpenManageFromPanel?: () => void
  isSubscribed?: boolean
  onSubscribe?: () => void
  onUnsubscribe?: () => void
  onReport?: () => void
}

export function ChannelInfoContent({
  channel,
  isOwner,
  onOpenManage,
  onOpenManageFromPanel,
  isSubscribed = false,
  onSubscribe,
  onUnsubscribe,
  onReport,
}: ChannelInfoContentProps) {
  const { t } = useTranslation()
  const initial = channel.name?.[0]?.toUpperCase() ?? '?'

  const handleManage = () => {
    onOpenManageFromPanel?.()
    onOpenManage?.()
  }

  const channelUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/community/channels/${channel.slug}`
      : `/community/channels/${channel.slug}`

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(channelUrl)
      toast.success(t('channel.copyLink'))
    } catch {
      toast.error(t('common.error'))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* 1. Banner */}
      {channel.banner_url && (
        <div
          className="w-full overflow-hidden rounded-t-lg aspect-[21/9] bg-muted shrink-0 -mx-0"
          style={{ maxHeight: '140px' }}
        >
          <img
            src={normalizeR2Url(channel.banner_url) ?? ''}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* 2. Profile header: avatar, name, subscribers */}
      <div className="flex flex-col items-center text-center">
        <Avatar className="h-20 w-20 rounded-[var(--radius-md)] shrink-0 border-2 border-background">
          <AvatarImage src={normalizeR2Url(channel.avatar_url ?? '') ?? undefined} alt={channel.name} />
          <AvatarFallback className="rounded-[var(--radius-md)] text-2xl">{initial}</AvatarFallback>
        </Avatar>
        <h2 className="mt-2 text-lg font-semibold text-foreground truncate max-w-full">{channel.name}</h2>
        {channel.subscribers_count != null && (
          <p className="text-sm text-muted-foreground">
            {channel.subscribers_count.toLocaleString()} {t('channel.subscribers')}
          </p>
        )}
      </div>

      {/* 3. Action row */}
      <div className="flex flex-wrap gap-2">
        {(onSubscribe != null || onUnsubscribe != null) && (
          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px] flex-1 min-w-0"
            onClick={isSubscribed ? onUnsubscribe : onSubscribe}
          >
            {isSubscribed ? t('channel.unsubscribe') : t('channel.subscribe')}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="min-h-[44px] shrink-0"
          asChild
        >
          <Link to={`/community/channels/${channel.slug}`}>{t('channel.discuss')}</Link>
        </Button>
        {isOwner && (onOpenManage != null || onOpenManageFromPanel != null) && (
          <Button variant="outline" size="sm" className="min-h-[44px] shrink-0" onClick={handleManage}>
            {t('channel.manage')}
          </Button>
        )}
      </div>

      {/* 4. Link (slug) */}
      <div>
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
          {t('channel.link')}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-sm text-foreground truncate flex-1 min-w-0" title={channelUrl}>
            {channelUrl}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 min-w-[44px] min-h-[44px] shrink-0"
            onClick={handleCopyLink}
            aria-label={t('channel.copyLink')}
          >
            <Copy className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>

      {/* 5. Description */}
      {channel.description && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
            {t('channel.description')}
          </h3>
          <p className="text-sm text-foreground whitespace-pre-wrap">{channel.description}</p>
        </div>
      )}

      {/* 6. Hubs */}
      {channel.hubs && channel.hubs.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
            {t('channel.linkedHubs')}
          </h3>
          <ul className="flex flex-wrap gap-x-2 gap-y-1">
            {channel.hubs.map((hub) => (
              <li key={hub.id}>
                <Link
                  to={`/community/hubs/${hub.slug}`}
                  className="text-sm text-primary hover:underline"
                >
                  {hub.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 7. Owner */}
      {channel.owner && (
        <p className="text-sm text-muted-foreground">
          {t('channel.editorial')}: @{channel.owner.username}
        </p>
      )}

      {/* 8. Bottom actions: Leave channel, Report */}
      <div className="border-t border-border pt-3 space-y-1">
        {isSubscribed && onUnsubscribe && (
          <button
            type="button"
            className="flex items-center gap-2 w-full min-h-[44px] px-2 py-2 rounded-md text-sm text-foreground hover:bg-muted/60 transition-colors text-left"
            onClick={onUnsubscribe}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden />
            <span>{t('channel.leaveChannel')}</span>
          </button>
        )}
        {onReport && (
          <button
            type="button"
            className="flex items-center gap-2 w-full min-h-[44px] px-2 py-2 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors text-left"
            onClick={onReport}
          >
            <Flag className="h-4 w-4 shrink-0" aria-hidden />
            <span>{t('channel.report')}</span>
          </button>
        )}
      </div>
    </div>
  )
}
