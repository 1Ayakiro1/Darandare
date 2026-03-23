/**
 * Blog info body in Telegram style: banner, avatar, name, subscribers,
 * action buttons, link (slug), description, hubs, owner, leave/report.
 * Used inside BlogInfoSheet and as right panel content in AppShell.
 */
import { useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper'
import { getHubDisplayName } from '@/lib/hub-i18n'
import type { Blog } from '@/types/blog'
import type { Post } from '@/types/post'
import { Copy, Flag, QrCode, SignOut, X, Bell, UserPlus } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'

export interface BlogInfoContentProps {
  blog: Blog
  posts?: Post[]
  /** Realm slug for correct blog URL (e.g. /:realmSlug/community/blogs/:slug). When set, copy link and Discuss link use realm. */
  realmSlug?: string | null
  isOwner: boolean
  isAdmin?: boolean
  onOpenManage?: () => void
  /** When used in right panel, call to close panel before opening Manage sheet */
  onOpenManageFromPanel?: () => void
  onOpenSettings?: () => void
  isSubscribed?: boolean
  onSubscribe?: () => void
  onUnsubscribe?: () => void
  onReport?: () => void
  onToggleNotifications?: () => void
  onInvite?: () => void
}

export function BlogInfoContent({
  blog,
  realmSlug,
  isOwner,
  isAdmin = false,
  onOpenManage,
  onOpenManageFromPanel,
  onOpenSettings,
  isSubscribed = false,
  onSubscribe,
  onUnsubscribe,
  onReport,
  onToggleNotifications,
  onInvite,
  posts,
}: BlogInfoContentProps) {
  const { t } = useTranslation()
  const [isQrOpen, setIsQrOpen] = useState(false)
  const [qrStyle, setQrStyle] = useState<'default' | 'purple' | 'green'>('default')
  const [qrCopied, setQrCopied] = useState(false)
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

  const handleCopyQr = async () => {
    try {
      await navigator.clipboard.writeText(blogUrl)
      setQrCopied(true)
      toast.success(t('blog.copyQrLink'))
      setTimeout(() => setQrCopied(false), 1500)
    } catch {
      toast.error(t('common.error'))
    }
  }

  const qrCodeSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(blogUrl)}`

  return (
    <div className="overflow-hidden rounded-xl bg-surface shadow-sm divide-y divide-border max-h-[calc(100vh-4rem)] flex flex-col">
      <div className="overflow-y-auto min-h-0">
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
          <Avatar className="h-20 w-20 rounded-full ring-4 ring-background bg-muted">
            <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? undefined} alt={blog.name} />
            <AvatarFallback className="rounded-full text-2xl">{initial}</AvatarFallback>
          </Avatar>
        </div>
      </div>

      <div className="px-4 pt-12 pb-4 text-center">
        <h2 className="text-lg font-semibold text-foreground truncate">{blog.name}</h2>
        <p className="text-xs text-muted-foreground mt-1">ID: {blog.id}</p>
        {blog.subscribers_count != null && (
          <p className="text-sm text-muted-foreground mt-1">
            {blog.subscribers_count.toLocaleString()} {t('blog.subscribers')}
          </p>
        )}

        <div className="mt-3 space-y-2">
          {isAdmin && onOpenSettings ? (
            <Button
              variant="secondary"
              size="sm"
              className="w-full min-h-[44px] rounded-lg font-semibold"
              onClick={onOpenSettings}
            >
              {t('blog.settings')}
            </Button>
          ) : (onSubscribe != null || onUnsubscribe != null) ? (
            <Button
              variant="secondary"
              size="sm"
              className="w-full min-h-[44px] rounded-lg font-semibold"
              onClick={isSubscribed ? onUnsubscribe : onSubscribe}
            >
              {isSubscribed ? t('blog.unsubscribe') : t('blog.subscribe')}
            </Button>
          ) : null}

          {/* 3 action buttons: Report, Notifications, Invite */}
          <div className="grid grid-cols-3 gap-2">
            {onReport && (
              <button
                type="button"
                className="flex items-center justify-center h-10 rounded-[var(--radius-md)] bg-surface-hover hover:bg-muted transition-colors active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={onReport}
                aria-label={t('blog.report')}
                title={t('blog.report')}
              >
                <Flag size={18} className="text-destructive" aria-hidden />
              </button>
            )}
            {onToggleNotifications && (
              <button
                type="button"
                className="flex items-center justify-center h-10 rounded-[var(--radius-md)] bg-surface-hover hover:bg-muted transition-colors active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={onToggleNotifications}
                aria-label={t('blog.notifications')}
                title={t('blog.notifications')}
              >
                <Bell size={18} className="text-foreground" aria-hidden />
              </button>
            )}
            {onInvite && (
              <button
                type="button"
                className="flex items-center justify-center h-10 rounded-[var(--radius-md)] bg-surface-hover hover:bg-muted transition-colors active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={onInvite}
                aria-label={t('blog.invite')}
                title={t('blog.invite')}
              >
                <UserPlus size={18} className="text-primary" aria-hidden />
              </button>
            )}
          </div>

          {isOwner && (onOpenManage != null || onOpenManageFromPanel != null) && (
            <Button
              variant="outline"
              size="sm"
              className="w-full min-h-[44px] rounded-lg"
              onClick={handleManage}
            >
              {t('blog.manage')}
            </Button>
          )}
        </div>
      </div>

      {/* 4. Channel link + QR (single row) */}
      <div className="px-4 py-3 border-b border-border">
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
          {t('blog.channelLink')}
        </h3>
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
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 min-w-[44px] min-h-[44px]"
            onClick={() => setIsQrOpen(true)}
            aria-label={t('blog.openQr')}
          >
            <QrCode className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>

      {isQrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setIsQrOpen(false)}>
          <div
            className="relative w-full max-w-md rounded-2xl bg-surface p-4 shadow-2xl border border-border"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="text-base font-semibold text-foreground">{t('blog.qrTitle')}</h3>
              <button
                type="button"
                className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                onClick={() => setIsQrOpen(false)}
                aria-label={t('common.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-white p-3">
              <img
                src={qrCodeSrc}
                alt={t('blog.qrCodeAlt')}
                className="h-64 w-64 rounded-lg bg-white"
              />
              <p className="text-center text-sm text-muted-foreground">
                {t('blog.qrInstructions')}
              </p>
            </div>

            <div className="mt-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">{t('blog.qrBackground')}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={`h-8 w-8 rounded-full border ${qrStyle === 'default' ? 'border-primary' : 'border-border'} bg-white`}
                  onClick={() => setQrStyle('default')}
                  aria-label="Default"
                />
                <button
                  type="button"
                  className={`h-8 w-8 rounded-full border ${qrStyle === 'purple' ? 'border-primary' : 'border-border'} bg-gradient-to-br from-purple-300 to-indigo-300`}
                  onClick={() => setQrStyle('purple')}
                  aria-label="Purple"
                />
                <button
                  type="button"
                  className={`h-8 w-8 rounded-full border ${qrStyle === 'green' ? 'border-primary' : 'border-border'} bg-gradient-to-br from-emerald-300 to-teal-300`}
                  onClick={() => setQrStyle('green')}
                  aria-label="Green"
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button
                variant="default"
                size="sm"
                className="flex-1"
                onClick={handleCopyQr}
              >
                {qrCopied ? t('blog.copied') : t('blog.copyQr')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setIsQrOpen(false)}
              >
                {t('common.close')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Description */}
      <div className="px-4 py-3 border-b border-border">
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
          {t('blog.description')}
        </h3>
        <p className="text-sm text-foreground whitespace-pre-wrap">
          {blog.description || t('blog.descriptionMissing')}
        </p>
      </div>

      {/* 6. Hubs */}
      {blog.hubs && blog.hubs.length > 0 && (
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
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
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
            {t('blog.latestPosts')}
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
        <div className="px-4 py-3 border-b border-border">
          <p className="text-sm text-muted-foreground">
            {t('blog.editorial')}: @{blog.owner.username}
          </p>
        </div>
      )}

      {/* 8. Bottom actions: Leave blog, Report, Manage, Admin Settings */}
      <div className="px-4 py-3 space-y-2">
        {isSubscribed && onUnsubscribe && (
          <button
            type="button"
            className="w-full min-h-[44px] rounded-[var(--radius-md)] px-3 py-2.5 flex items-center gap-2 text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-foreground"
            onClick={onUnsubscribe}
          >
            <SignOut size={16} className="shrink-0" aria-hidden />
            <span>{t('blog.leaveBlog')}</span>
          </button>
        )}
        {onReport && (
          <button
            type="button"
            className="w-full min-h-[44px] rounded-[var(--radius-md)] px-3 py-2.5 flex items-center gap-2 text-sm font-medium transition-colors hover:bg-destructive/10 active:bg-destructive/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-destructive"
            onClick={onReport}
          >
            <Flag className="h-4 w-4 shrink-0" aria-hidden />
            <span>{t('blog.report')}</span>
          </button>
        )}

        {isOwner && (onOpenManage != null || onOpenManageFromPanel != null) && (
          <button
            type="button"
            className="w-full min-h-[44px] rounded-[var(--radius-md)] px-3 py-2.5 flex items-center gap-2 text-sm font-medium transition-colors hover:bg-primary/10 active:bg-primary/30 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-primary"
            onClick={handleManage}
          >
            <span>{t('blog.manage')}</span>
          </button>
        )}

        {isAdmin && onOpenSettings && (
          <button
            type="button"
            className="w-full min-h-[44px] rounded-[var(--radius-md)] px-3 py-2.5 flex items-center gap-2 text-sm font-medium transition-colors hover:bg-primary/10 active:bg-primary/30 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-primary"
            onClick={onOpenSettings}
          >
            <span>{t('blog.adminSettings')}</span>
          </button>
        )}
      </div>
    </div>
    </div>
  )
}
