/**
 * Blog info body in Telegram style: banner, avatar, name, subscribers,
 * action buttons, link (slug), description, hubs, owner, leave/report.
 * Used inside BlogInfoSheet and as right panel content in AppShell.
 */
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper'
import type { Blog } from '@/types/blog'
import { Copy, Flag, SignOut } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'

export interface BlogInfoContentProps {
  blog: Blog
  /** Realm slug for correct blog URL (e.g. /:realmSlug/community/blogs/:slug). When set, copy link and Discuss link use realm. */
  realmSlug?: string | null
  isOwner: boolean
  onOpenManage?: () => void
  /** When used in right panel, call to close panel before opening Manage sheet */
  onOpenManageFromPanel?: () => void
  isSubscribed?: boolean
  onSubscribe?: () => void
  onUnsubscribe?: () => void
  onReport?: () => void
}

export function BlogInfoContent({
  blog,
  realmSlug,
  isOwner,
  onOpenManage,
  onOpenManageFromPanel,
  isSubscribed = false,
  onSubscribe,
  onUnsubscribe,
  onReport,
}: BlogInfoContentProps) {
  const { t } = useTranslation()
  const initial = blog.name?.[0]?.toUpperCase() ?? '?'

  const handleManage = () => {
    onOpenManageFromPanel?.()
    onOpenManage?.()
  }

  const blogsPath = realmSlug ? `/${realmSlug}/community/blogs/${blog.slug}` : `/community/blogs/${blog.slug}`
  const blogUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${blogsPath}` : blogsPath

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(blogUrl)
      toast.success(t('blog.copyLink'))
    } catch {
      toast.error(t('common.error'))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* 1. Banner */}
      {blog.banner_url && (
        <div
          className="w-full overflow-hidden rounded-t-lg aspect-video bg-muted shrink-0 -mx-0"
          style={{ maxHeight: '140px' }}
        >
          <img
            src={getR2ImageSrcForBlog(blog.banner_url) ?? ''}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* 2. Profile header: avatar, name, subscribers */}
      <div className="flex flex-col items-center text-center">
        <Avatar className="h-20 w-20 rounded-[var(--radius-md)] shrink-0 border-2 border-background">
          <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? undefined} alt={blog.name} />
          <AvatarFallback className="rounded-[var(--radius-md)] text-2xl">{initial}</AvatarFallback>
        </Avatar>
        <h2 className="mt-2 text-lg font-semibold text-foreground truncate max-w-full">{blog.name}</h2>
        {blog.subscribers_count != null && (
          <p className="text-sm text-muted-foreground">
            {blog.subscribers_count.toLocaleString()} {t('blog.subscribers')}
          </p>
        )}
      </div>

      {/* 3. Action row */}
      <div className="flex flex-wrap gap-2">
        {(onSubscribe != null || onUnsubscribe != null) && (
          <Button
            variant="ghost"
            size="sm"
            className="min-h-[44px] flex-1 min-w-0 gap-2 rounded-[var(--radius-sm)] bg-primary/5 text-primary font-semibold border border-transparent hover:bg-primary/10 hover:text-primary focus-visible:ring-primary/40"
            onClick={isSubscribed ? onUnsubscribe : onSubscribe}
          >
            {isSubscribed ? t('blog.unsubscribe') : t('blog.subscribe')}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="min-h-[44px] shrink-0"
          asChild
        >
          <Link to={blogsPath}>{t('blog.discuss')}</Link>
        </Button>
        {isOwner && (onOpenManage != null || onOpenManageFromPanel != null) && (
          <Button variant="outline" size="sm" className="min-h-[44px] shrink-0" onClick={handleManage}>
            {t('blog.manage')}
          </Button>
        )}
      </div>

      {/* 4. Link (slug) */}
      <div>
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
          {t('blog.link')}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-sm text-foreground truncate flex-1 min-w-0" title={blogUrl}>
            {blogUrl}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 min-w-[44px] min-h-[44px] shrink-0"
            onClick={handleCopyLink}
            aria-label={t('blog.copyLink')}
          >
            <Copy className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>

      {/* 5. Description */}
      {blog.description && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
            {t('blog.description')}
          </h3>
          <p className="text-sm text-foreground whitespace-pre-wrap">{blog.description}</p>
        </div>
      )}

      {/* 6. Hubs */}
      {blog.hubs && blog.hubs.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
            {t('blog.linkedHubs')}
          </h3>
          <ul className="flex flex-wrap gap-x-2 gap-y-1">
            {blog.hubs.map((hub) => (
              <li key={hub.id}>
                <Link
                  to={realmSlug ? `/${realmSlug}/community/hubs/${hub.slug}` : `/community/hubs/${hub.slug}`}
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
      {blog.owner && (
        <p className="text-sm text-muted-foreground">
          {t('blog.editorial')}: @{blog.owner.username}
        </p>
      )}

      {/* 8. Bottom actions: Leave blog, Report */}
      <div className="border-t border-border pt-3 space-y-1">
        {isSubscribed && onUnsubscribe && (
          <button
            type="button"
            className="flex items-center gap-2 w-full min-h-[44px] px-2 py-2 rounded-md text-sm text-foreground hover:bg-muted/60 transition-colors text-left"
            onClick={onUnsubscribe}
          >
            <SignOut size={16} className="shrink-0" aria-hidden />
            <span>{t('blog.leaveBlog')}</span>
          </button>
        )}
        {onReport && (
          <button
            type="button"
            className="flex items-center gap-2 w-full min-h-[44px] px-2 py-2 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors text-left"
            onClick={onReport}
          >
            <Flag className="h-4 w-4 shrink-0" aria-hidden />
            <span>{t('blog.report')}</span>
          </button>
        )}
      </div>
    </div>
  )
}
