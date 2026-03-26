/**
 * Blog info body in Telegram style: banner, avatar, name, subscribers,
 * action buttons, link (slug), description, hubs, owner, leave/report.
 * Used inside BlogInfoSheet and as right panel content in AppShell.
 */
import { useState } from 'react'
import { BlogUserManageDialog } from '@/components/community/BlogUserManageDialog'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper'
import { banUserInBlog } from '@/api/blogs'
import { useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getHubDisplayName } from '@/lib/hub-i18n'
import type { Blog } from '@/types/blog'
import type { Post } from '@/types/post'
import { Copy, Flag, QrCode, X, Bell, Gear, DotsThreeVertical, ShareNetwork, Prohibit } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { MagnifyingGlass } from '@phosphor-icons/react'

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
  onReportUser?: (userId: string, username: string) => void
  onToggleNotifications?: () => void
  /** Users list for the blog */
  users?: Array<{
    id: string
    username: string
    avatar_url?: string | null
    role?: string
  }>
}

export function BlogInfoContent({
  blog,
  realmSlug,
  isOwner,
  isAdmin,
  isSubscribed,
  posts,
  users,
  onSubscribe,
  onUnsubscribe,
  onReport,
  onReportUser,
  onOpenSettings,
  onOpenManage,
  onOpenManageFromPanel,
  onToggleNotifications,
}: BlogInfoContentProps) {
  const { t } = useTranslation()
  const [isQrOpen, setIsQrOpen] = useState(false)
  const [isBannerSelectorOpen, setIsBannerSelectorOpen] = useState(false)
  const [selectedBannerStyle, setSelectedBannerStyle] = useState<number>(0)
  const [qrCopied, setQrCopied] = useState(false)
  const [memberSearchQuery, setMemberSearchQuery] = useState('')
  const [manageUser, setManageUser] = useState<{ id: string; username: string; avatar_url?: string | null; role?: string } | null>(null)
  
  const queryClient = useQueryClient()
  const [banDialogOpen, setBanDialogOpen] = useState(false)
  const [userToBan, setUserToBan] = useState<{ id: string; username: string; avatar_url?: string | null; role?: string } | null>(null)
  const [banDuration, setBanDuration] = useState('24h')
  const [customHours, setCustomHours] = useState('')
  const [banReason, setBanReason] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const openBanDialog = (user: any) => {
    setUserToBan(user)
    setBanReason('')
    setBanDuration('24h')
    setCustomHours('')
    setBanDialogOpen(true)
  }

  const handleBanUser = async () => {
    if (!userToBan) return
    setActionLoading(userToBan.id)
    try {
      let expiresAt: string | null = null;
      if (banDuration !== "permanent") {
        let hours = 24;
        if (banDuration === "custom") {
          hours = Number(customHours) || 24;
        } else {
          const match = banDuration.match(/^(d+)(h|d)$/);
          if (match) {
            const val = parseInt(match[1], 10);
            if (match[2] === 'h') hours = val;
            if (match[2] === 'd') hours = val * 24;
          }
        }
        expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
      }

      await banUserInBlog(blog.id, userToBan.id, banReason.trim() || undefined, expiresAt || undefined)
      queryClient.invalidateQueries({ queryKey: ['blog-bans', blog.id] });
      queryClient.invalidateQueries({ queryKey: ['blog-users', blog.id] });
      queryClient.invalidateQueries({ queryKey: ['blog-members', blog.id] });
      setBanDialogOpen(false)
      setUserToBan(null)
      toast.success(t('blog.userBanned', { defaultValue: 'Пользователь забанен' }))
    } catch (error) {
      toast.error(t('common.error', { defaultValue: 'Произошла ошибка' }))
    } finally {
      setActionLoading(null)
    }
  }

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
    // Mobile: use native share
    if (typeof window !== 'undefined' && 'share' in navigator && window.innerWidth < 768) {
      try {
        await navigator.share({
          title: blog.name,
          text: blog.description || `Check out ${blog.name}`,
          url: blogUrl,
        })
      } catch (error) {
        // If native share fails, fall back to copy link
        handleCopyLink()
      }
    } else {
      // Desktop: just copy link
      handleCopyLink()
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

  const bannerGradients = [
    'bg-gradient-to-r from-primary/20 via-transparent to-primary/10',
    'bg-gradient-to-br from-blue-500/30 via-purple-500/20 to-pink-500/30',
    'bg-gradient-to-tr from-emerald-500/30 via-teal-500/20 to-cyan-500/30',
    'bg-gradient-to-bl from-orange-500/30 via-red-500/20 to-rose-500/30',
    'bg-gradient-to-r from-indigo-500/30 via-violet-500/20 to-fuchsia-500/30',
    'bg-gradient-to-br from-amber-500/30 via-yellow-500/20 to-lime-500/30',
    'bg-gradient-to-tr from-cyan-500/30 via-sky-500/20 to-blue-500/30',
    'bg-gradient-to-bl from-rose-500/30 via-pink-500/20 to-purple-500/30',
    'bg-gradient-to-r from-teal-500/30 via-emerald-500/20 to-green-500/30',
    'bg-gradient-to-br from-violet-500/30 via-indigo-500/20 to-blue-500/30',
  ]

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
          <div className={`h-full w-full ${bannerGradients[selectedBannerStyle]}`} aria-hidden />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/25 to-transparent" aria-hidden />

        {(isOwner || isAdmin) && (
          <button
            type="button"
            className="absolute top-3 right-3 rounded-lg p-2 bg-black/40 hover:bg-black/60 text-white/90 hover:text-white transition-colors backdrop-blur-sm"
            onClick={() => setIsBannerSelectorOpen(true)}
            aria-label={t('blog.changeBanner')}
          >
            <Gear size={20} aria-hidden />
          </button>
        )}

        <div className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-1/2">
          <Avatar className="h-20 w-20 rounded-[var(--radius-md)] ring-4 ring-background bg-muted">
            <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? undefined} alt={blog.name} />
            <AvatarFallback className="rounded-[var(--radius-md)] text-2xl">{initial}</AvatarFallback>
          </Avatar>
        </div>
      </div>

      <div className="px-4 pt-12 pb-4 text-center">
        <h2 className="text-lg font-semibold text-foreground truncate">{blog.name}</h2>
        {blog.subscribers_count != null && (
          <p className="text-sm text-muted-foreground mt-1">
            {blog.subscribers_count.toLocaleString()} {t('blog.subscribers')}
          </p>
        )}

        <div className="mt-3 space-y-2">
          {(isOwner || isAdmin) && onOpenSettings ? (
            <Button
              variant="secondary"
              size="sm"
              className="w-full min-h-[38px] rounded-lg font-semibold"
              onClick={onOpenSettings}
            >
              {t('blog.settings')}
            </Button>
          ) : (onSubscribe != null || onUnsubscribe != null) ? (
            <Button
              variant="secondary"
              size="sm"
              className="w-full min-h-[38px] rounded-lg font-semibold"
              onClick={isSubscribed ? onUnsubscribe : onSubscribe}
            >
              {isSubscribed ? t('blog.unsubscribe') : t('blog.subscribe')}
            </Button>
          ) : null}

          {/* 3 action buttons: Report, Share, Notifications */}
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
            <button
              type="button"
              className="flex items-center justify-center h-10 rounded-[var(--radius-md)] bg-surface-hover hover:bg-muted transition-colors active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={handleShare}
              aria-label={t('common.share')}
              title={t('common.share')}
            >
              <ShareNetwork size={18} className="text-primary" aria-hidden />
            </button>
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
          </div>

          {(isOwner || isAdmin) && (onOpenManage != null || onOpenManageFromPanel != null) && (
            <Button
              variant="outline"
              size="sm"
              className="w-full min-h-[44px] rounded-lg"
              onClick={handleManage}
            >
              {t('blog.manageUsers', { defaultValue: 'Управление пользователями' })}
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
            className="relative w-full max-w-sm rounded-2xl bg-background p-6 shadow-2xl border border-border"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4">
              <h3 className="text-base font-semibold text-foreground">{t('blog.qrTitle')}</h3>
              <button
                type="button"
                className="rounded-full p-1 text-muted-foreground hover:bg-muted transition-colors"
                onClick={() => setIsQrOpen(false)}
                aria-label={t('common.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="h-64 w-64 rounded-xl bg-card flex items-center justify-center overflow-hidden border border-border mx-auto">
              <img
                src={qrCodeSrc}
                alt={t('blog.qrCodeAlt')}
                className="h-56 w-56 object-contain"
              />
            </div>
            <p className="text-center text-sm text-muted-foreground mt-4">
              {t('blog.qrInstructions')}
            </p>

            <div className="flex gap-2 pt-4">
              <Button
                variant="secondary"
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

      {isBannerSelectorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setIsBannerSelectorOpen(false)}>
          <div
            className="relative w-full max-w-sm rounded-2xl bg-surface p-6 shadow-2xl border border-border"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h3 className="text-base font-semibold text-foreground">{t('blog.selectBanner') || 'Select Banner Style'}</h3>
              <button
                type="button"
                className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                onClick={() => setIsBannerSelectorOpen(false)}
                aria-label={t('common.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {bannerGradients.map((gradient, index) => (
                <button
                  key={index}
                  type="button"
                  className={`relative h-20 rounded-xl ${gradient} border-2 transition-all ${selectedBannerStyle === index ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:border-primary/50'}`}
                  onClick={() => setSelectedBannerStyle(index)}
                  aria-label={`Banner style ${index + 1}`}
                >
                  {selectedBannerStyle === index && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-primary text-primary-foreground rounded-full p-1">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>

            <div className="mt-6 flex gap-2">
              <Button
                variant="default"
                size="sm"
                className="flex-1"
                onClick={async () => {
                  try {
                    // TODO: Save selected banner style to backend
                    toast.success(t('blog.bannerUpdated') || 'Banner updated');
                    setIsBannerSelectorOpen(false);
                  } catch (e) {
                    toast.error(t('common.error') || 'Error');
                  }
                }}
              >
                {t('common.save') || 'Save'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setIsBannerSelectorOpen(false)}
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

      {/* 7. Administration */}
      {(() => {
        const admins = (users || []).filter(u => u.role === 'admin' || u.role === 'owner') || [];
        const isHidden = blog.hide_administration && !isOwner && !isAdmin;
        return (
          <div className="px-4 py-3 border-t border-border">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
              {t('blog.administration') || 'Администрация'}
            </h3>
            {isHidden || admins.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-2">
                {t('blog.administrationHidden') || 'Администрация скрыта владельцем блога'}
              </div>
            ) : (
              <div className="space-y-2">
                {admins.map((user) => (
              <div key={user.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/50">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.avatar_url ?? undefined} alt={user.username} />
                    <AvatarFallback className="text-xs">
                      {user.username?.[0]?.toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-foreground">@{user.username}</span>
                    <span className="text-xs text-primary font-medium">
                      {user.role === 'owner' ? (t('blog.owner') || 'Владелец') : (t('blog.administrator') || 'Администратор')}
                    </span>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="h-8 w-8 rounded-md p-0 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      aria-label="More options"
                    >
                      <DotsThreeVertical size={16} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {(isOwner || isAdmin) && (
                      <DropdownMenuItem
                        className="gap-2"
                        onClick={() => {
                          setManageUser(user)
                        }}
                      >
                        {t('blog.manageUser') || 'Управлять пользователем'}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      className="gap-2"
                      onClick={() => {
                        const profileUrl = realmSlug ? `/${realmSlug}/profile/${user.username}` : `/profile/${user.username}`
                        window.open(profileUrl, '_blank')
                      }}
                    >
                      {t('blog.viewProfile') || 'Профиль'}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="gap-2"
                      onClick={() => {
                        navigator.clipboard.writeText(user.id)
                        toast.success(t('blog.userIdCopied') || 'ID скопирован')
                      }}
                    >
                      {t('blog.copyUserId') || 'Копировать ID'}
                    </DropdownMenuItem>
                    {user.role !== 'owner' && (
                      <DropdownMenuItem
                        className="gap-2 text-destructive focus:text-destructive"
                        onClick={() => onReportUser?.(user.id, user.username)}
                      >
                        {t('blog.reportUser') || 'Пожаловаться'}
                      </DropdownMenuItem>
                    )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
            )}
          </div>
        )
      })()}

      {/* 8. Users List */}
      {(() => {
        const members = (users || []).filter(u => u.role !== 'admin' && u.role !== 'owner') || [];
        // show_members_list defaults to true. hide_users overrides it if present.
        const shouldHide = (blog.hide_users || blog.show_members_list === false) && !isOwner && !isAdmin;
        
        if (members.length === 0 && !shouldHide) return null;

        const filteredMembers = memberSearchQuery.trim()
          ? members.filter(u => u.username.toLowerCase().includes(memberSearchQuery.toLowerCase()))
          : members;
        
        return (
          <div className="px-4 py-3 border-t border-border flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                {t('blog.members') || 'Участники'} {shouldHide ? '' : `(${members.length})`}
              </h3>
            </div>
            
            {shouldHide ? (
              <div className="text-sm text-muted-foreground text-center py-2">
                {t('blog.membersHidden') || 'Список участников скрыт'}
              </div>
            ) : (
              <>
                <div className="relative">
                  <MagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={14} />
                  <Input
                    placeholder={t('blog.searchLocalUsers', { defaultValue: 'Поиск среди участников блога...' })}
                    value={memberSearchQuery}
                    onChange={(e) => setMemberSearchQuery(e.target.value)}
                    className="pl-9 h-8 text-xs"
                  />
                </div>
                
                {filteredMembers.length === 0 ? (
                  <div className="text-sm text-muted-foreground text-center py-4">
                    {t('blog.noUsersFound', { defaultValue: 'Пользователи не найдены' })}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1 -mr-1 custom-scrollbar">
                    {filteredMembers.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarImage src={user.avatar_url ?? undefined} alt={user.username} />
                            <AvatarFallback className="text-xs">
                              {user.username?.[0]?.toUpperCase() || '?'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-medium text-foreground truncate">@{user.username}</span>
                            {user.role && (
                              <span className="text-xs text-muted-foreground truncate">{user.role}</span>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className="h-8 w-8 shrink-0 rounded-md p-0 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors ml-1"
                              aria-label="More options"
                            >
                              <DotsThreeVertical size={16} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              className="gap-2"
                              onClick={() => {
                                const profileUrl = realmSlug ? `/${realmSlug}/profile/${user.username}` : `/profile/${user.username}`
                                window.open(profileUrl, '_blank')
                              }}
                            >
                              {t('blog.viewProfile') || 'Профиль'}
                            </DropdownMenuItem>
                            {(isOwner || isAdmin) && (
                              <DropdownMenuItem
                                className="gap-2"
                                onClick={() => setManageUser(user)}
                              >
                                {t('blog.manageUser') || 'Управлять пользователем'}
                              </DropdownMenuItem>
                            )}
                            {(isOwner || isAdmin) && (
                              <DropdownMenuItem
                                className="gap-2 text-destructive focus:text-destructive"
                                onClick={() => openBanDialog(user)}
                              >
                                <Prohibit size={16} />
                                {t('blog.banUser') || 'Забанить пользователя'}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="gap-2"
                              onClick={() => {
                                navigator.clipboard.writeText(user.id)
                                toast.success(t('blog.userIdCopied') || 'ID скопирован')
                              }}
                            >
                              {t('blog.copyUserId') || 'Копировать ID'}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="gap-2 text-destructive focus:text-destructive"
                              onClick={() => {
                                onReportUser?.(user.id, user.username)
                              }}
                            >
                              {t('blog.reportUser') || 'Пожаловаться'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )
      })()}

      
      {/* Ban Dialog */}
      <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('blog.banUser') || 'Ban User'}</DialogTitle>
            <DialogDescription>
              {t('blog.banDescription', { defaultValue: 'Вы уверены, что хотите забанить пользователя @' })}{userToBan?.username}?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>{t('admin.users.banDuration') || 'Срок бана'}</Label>
              <Select value={banDuration} onValueChange={setBanDuration}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1h">1 {t('admin.users.hour') || 'час'}</SelectItem>
                  <SelectItem value="6h">6 {t('admin.users.hours') || 'часов'}</SelectItem>
                  <SelectItem value="12h">12 {t('admin.users.hours') || 'часов'}</SelectItem>
                  <SelectItem value="24h">24 {t('admin.users.hours') || 'часа'}</SelectItem>
                  <SelectItem value="3d">3 {t('admin.users.days') || 'дня'}</SelectItem>
                  <SelectItem value="7d">7 {t('admin.users.days') || 'дней'}</SelectItem>
                  <SelectItem value="14d">14 {t('admin.users.days') || 'дней'}</SelectItem>
                  <SelectItem value="30d">30 {t('admin.users.days') || 'дней'}</SelectItem>
                  <SelectItem value="permanent">{t('admin.users.permanent') || 'Навсегда'}</SelectItem>
                  <SelectItem value="custom">{t('admin.users.custom') || 'Свой срок (часы)'}</SelectItem>
                </SelectContent>
              </Select>
              {banDuration === 'custom' && (
                <div className="flex items-center gap-2 mt-2">
                  <Input
                    type="number"
                    min="1"
                    placeholder={t('admin.users.customHoursPlaceholder') || 'Кол-во часов'}
                    value={customHours}
                    onChange={(e) => setCustomHours(e.target.value)}
                    className="w-32"
                  />
                  <span className="text-sm text-muted-foreground">{t('admin.users.hours') || 'часов'}</span>
                </div>
              )}
            </div>
            <div>
              <Label>{t('blog.banReasonOptional') || 'Причина бана (необязательно)'}</Label>
              <Textarea
                className="mt-1.5"
                placeholder={t('blog.banReasonPlaceholder') || 'Укажите причину для пользователя...'}
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleBanUser} disabled={actionLoading === userToBan?.id}>
              {actionLoading === userToBan?.id ? t('common.processing') : t('blog.confirmBan')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {manageUser && (
        <BlogUserManageDialog
          open={!!manageUser}
          onOpenChange={(open) => !open && setManageUser(null)}
          blogId={blog.id}
          user={manageUser}
          isCurrentUserOwner={isOwner}
        />
      )}

      </div>
    </div>
  )
}
