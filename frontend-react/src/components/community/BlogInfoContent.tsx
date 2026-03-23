/**
 * Blog info body in Telegram style: banner, avatar, name, subscribers,
 * action buttons, link (slug), description, hubs, owner, leave/report.
 * Used inside BlogInfoSheet and as right panel content in AppShell.
 */
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper'
import { getHubDisplayName } from '@/lib/hub-i18n'
import type { Blog } from '@/types/blog'
import type { Post } from '@/types/post'
import { Copy, Flag, SignOut } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'

export interface BlogInfoContentProps {
  blog: Blog
  onShare?: () => void
  posts?: Post[]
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
  onShare,
  posts,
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

  const handleShare = async () => {
    if (onShare) {
      onShare()
      return
    }

    try {
      if (navigator.share) {
        await navigator.share({
          title: blog.name,
          url: blogUrl,
        })
      } else {
        await handleCopyLink()
      }
    } catch {
      toast.error(t('common.error'))
    }
  }

  const qrCodeSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(blogUrl)}`

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <div className="relative h-44 bg-muted">
        {blog.banner_url ? (
          <img
            src={getR2ImageSrcForBlog(blog.banner_url) ?? ''}
            alt={blog.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-r from-primary/20 via-transparent to-primary/10" aria-hidden />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/25 to-transparent" aria-hidden />

        <div className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-1/2">
          <Avatar className="h-20 w-20 rounded-xl border-4 border-background bg-muted">
            <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? undefined} alt={blog.name} />
            <AvatarFallback className="rounded-xl text-2xl">{initial}</AvatarFallback>
          </Avatar>
        </div>
      </div>

      <div className="pt-8 pb-4 px-4 text-center">
        <h2 className="text-lg font-semibold text-foreground truncate">{blog.name}</h2>
        <p className="text-xs text-muted-foreground mt-1">ID: {blog.id}</p>
        {blog.subscribers_count != null && (
          <p className="text-sm text-muted-foreground mt-1">
            {blog.subscribers_count.toLocaleString()} {t('blog.subscribers')}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2 justify-center">
          {(onSubscribe != null || onUnsubscribe != null) && (
            <Button
              variant="ghost"
              size="sm"
              className="min-h-[44px] flex-1 min-w-[110px] gap-2 rounded-lg bg-primary/5 text-primary font-semibold border border-transparent hover:bg-primary/10 hover:text-primary focus-visible:ring-primary/40"
              onClick={isSubscribed ? onUnsubscribe : onSubscribe}
            >
              {isSubscribed ? t('blog.unsubscribe') : t('blog.subscribe')}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px] min-w-[110px] rounded-lg"
            asChild
          >
            <Link to={blogsPath}>{t('blog.discuss')}</Link>
          </Button>
          {isOwner && (onOpenManage != null || onOpenManageFromPanel != null) && (
            <Button
              variant="outline"
              size="sm"
              className="min-h-[44px] min-w-[110px] rounded-lg"
              onClick={handleManage}
            >
              {t('blog.manage')}
            </Button>
          )}
        </div>
      </div>

      {/* 4. Channel link + QR */}
      <div className="border-t border-border px-4 py-3">
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
          {t('blog.channelLink') || 'Ссылка канала'}
        </h3>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-foreground truncate flex-1" title={blogUrl}>
              {blogUrl}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 min-w-[44px] min-h-[44px]"
              onClick={handleCopyLink}
              aria-label={t('blog.copyLink')}
            >
              <Copy className="h-4 w-4" aria-hidden />
            </Button>
          </div>
          <div className="flex flex-col items-center gap-2">
            <img src={qrCodeSrc} alt={t('blog.qrCodeAlt') || 'QR code'} className="h-32 w-32 rounded border border-border" />
            <Button variant="outline" size="sm" onClick={handleShare}>
              {t('blog.shareQr') || 'Поделиться QR'}
            </Button>
          </div>
        </div>
      </div>

      {/* 5. Link (slug) */}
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
                  {getHubDisplayName(hub, t)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {posts && posts.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
            {t('blog.latestPosts') || 'Статьи блога'}
          </h3>
          <ul className="space-y-1">
            {posts.slice(0, 6).map((post) => (
              <li key={post.id}>
                <Link
                  to={realmSlug ? `/${realmSlug}/community/posts/${post.id}` : `/community/posts/${post.id}`}
                  className="flex items-center justify-between text-sm text-foreground hover:text-primary hover:underline"
                >
                  <span className="truncate">{post.title || t('blog.untitled')}</span>
                  <span className="text-xs text-muted-foreground">{new Date(post.published_at).toLocaleDateString()}</span>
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
