import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LucideIcon, LucideProps } from 'lucide-react'
import {
  Share2,
  Copy,
  Check,
  Twitter,
  Facebook,
  Send,
  Linkedin,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Mail,
  Link2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'

function DiscordIcon(props: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M20.317 4.37A17.643 17.643 0 0 0 16.61 3c-.18.32-.386.75-.53 1.09a16.14 16.14 0 0 0-4.16 0c-.144-.34-.35-.77-.53-1.09a17.64 17.64 0 0 0-3.71 1.37C4.275 8.14 3.76 11.81 4.07 15.43a17.94 17.94 0 0 0 4.43 2.18c.36-.52.68-1.07.96-1.65-.52-.19-1.01-.42-1.47-.68l.34-.27c2.82 1.31 5.89 1.31 8.69 0l.34.27c-.46.26-.95.5-1.47.68.28.58.6 1.13.96 1.65a17.94 17.94 0 0 0 4.43-2.18c.31-3.23-.27-6.86-1.96-11.06ZM9.35 13.48c-.85 0-1.55-.78-1.55-1.74 0-.95.68-1.73 1.55-1.73.88 0 1.57.79 1.55 1.73 0 .96-.68 1.74-1.55 1.74Zm5.29 0c-.85 0-1.55-.78-1.55-1.74 0-.95.68-1.73 1.55-1.73.88 0 1.57.79 1.55 1.73 0 .96-.68 1.74-1.55 1.74Z" />
    </svg>
  )
}

function RedditIcon(props: LucideProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  )
}

function InstagramIcon(props: LucideProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  )
}

function YoutubeIcon(props: LucideProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

function GithubIcon(props: LucideProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  )
}

const SHARE_ITEMS_PER_PAGE = 6

export interface ArticleSharePanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  url: string
  shareTitle: string
  articleTitle?: string
}

export function ArticleSharePanel({
  open,
  onOpenChange,
  url,
  shareTitle,
  articleTitle = '',
}: ArticleSharePanelProps) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [copySuccess, setCopySuccess] = useState(false)
  const [sharePage, setSharePage] = useState(0)
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const canUseNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const shareTargets = useMemo<
    Array<{
      label: string
      description: string
      icon: LucideIcon | React.ComponentType<{ className?: string }>
      href: string
    }>
  >(() => {
    if (!url) return []
    const encodedUrl = encodeURIComponent(url)
    const encodedTitle = encodeURIComponent(shareTitle)
    return [
      {
        label: t('article.shareOnX'),
        description: t('article.shareOnXDescription'),
        icon: Twitter,
        href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      },
      {
        label: t('article.shareOnFacebook'),
        description: t('article.shareOnFacebookDescription'),
        icon: Facebook,
        href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      },
      {
        label: t('article.shareOnLinkedIn'),
        description: t('article.shareOnLinkedInDescription'),
        icon: Linkedin,
        href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      },
      {
        label: t('article.sendViaTelegram'),
        description: t('article.sendViaTelegramDescription'),
        icon: Send,
        href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
      },
      {
        label: t('article.shareViaWhatsApp'),
        description: t('article.shareViaWhatsAppDescription'),
        icon: MessageCircle,
        href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
      },
      {
        label: t('article.shareViaEmail'),
        description: t('article.shareViaEmailDescription'),
        icon: Mail,
        href: `mailto:?subject=${encodedTitle}&body=${encodedTitle}%20${encodedUrl}`,
      },
      {
        label: t('article.shareOnReddit'),
        description: t('article.shareOnRedditDescription'),
        icon: RedditIcon,
        href: `https://reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
      },
      {
        label: t('article.shareOnDiscord'),
        description: t('article.shareOnDiscordDescription'),
        icon: DiscordIcon,
        href: `https://discord.com/`,
      },
      {
        label: t('article.shareOnInstagram'),
        description: t('article.shareOnInstagramDescription'),
        icon: InstagramIcon,
        href: `https://www.instagram.com/`,
      },
      {
        label: t('article.shareOnYouTube'),
        description: t('article.shareOnYouTubeDescription'),
        icon: YoutubeIcon,
        href: `https://www.youtube.com/`,
      },
      {
        label: t('article.shareOnGitHub'),
        description: t('article.shareOnGitHubDescription'),
        icon: GithubIcon,
        href: `https://github.com/`,
      },
      {
        label: t('article.copyLink'),
        description: t('article.copyLinkDescription'),
        icon: Link2,
        href: url,
      },
    ]
  }, [url, shareTitle, t])

  const totalPages = Math.ceil(shareTargets.length / SHARE_ITEMS_PER_PAGE)
  const currentPageItems = shareTargets.slice(
    sharePage * SHARE_ITEMS_PER_PAGE,
    (sharePage + 1) * SHARE_ITEMS_PER_PAGE
  )

  const handleClose = useCallback(
    (nextOpen: boolean) => {
      onOpenChange(nextOpen)
      if (!nextOpen) {
        setCopySuccess(false)
        setSharePage(0)
        if (copyTimeoutRef.current) {
          clearTimeout(copyTimeoutRef.current)
          copyTimeoutRef.current = null
        }
      }
    },
    [onOpenChange]
  )

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
    }
  }, [])

  const handleCopyLink = useCallback(async () => {
    if (!url) return
    try {
      if (!('clipboard' in navigator)) throw new Error('Clipboard API is not available')
      await navigator.clipboard.writeText(url)
      setCopySuccess(true)
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current)
      }
      copyTimeoutRef.current = setTimeout(() => setCopySuccess(false), 2000)
      toast({
        title: t('article.linkCopied'),
        description: t('article.linkCopiedDescription'),
      })
    } catch {
      toast({
        title: t('article.copyError'),
        description: t('article.copyErrorDescription'),
        variant: 'destructive',
      })
    }
  }, [url, toast, t])

  const handleNativeShare = useCallback(async () => {
    if (!url || !canUseNativeShare) return
    try {
      await navigator.share({
        title: articleTitle || shareTitle,
        url,
      })
      onOpenChange(false)
      toast({
        title: t('article.shared'),
        description: t('article.sharedDescription'),
      })
    } catch (err: unknown) {
      if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') return
      toast({
        title: t('article.shareFailed'),
        description: t('article.shareFailedDescription'),
        variant: 'destructive',
      })
    }
  }, [url, articleTitle, shareTitle, canUseNativeShare, onOpenChange, toast, t])

  const handleExternalShare = useCallback(
    (targetUrl: string) => {
      if (!url) return
      if (targetUrl === url) {
        handleCopyLink()
        return
      }
      window.open(targetUrl, '_blank', 'noopener,noreferrer')
      onOpenChange(false)
    },
    [url, handleCopyLink, onOpenChange]
  )

  return (
    <ResponsiveModal open={open} onOpenChange={handleClose}>
      <ResponsiveModal.Content className="sm:max-w-lg">
        <ResponsiveModal.Header>
          <ResponsiveModal.Title className="text-xl">
            {t('article.shareArticle')}
          </ResponsiveModal.Title>
          <ResponsiveModal.Description className="text-base">
            {t('article.shareArticleDescription', {
              title: articleTitle || t('article.thisArticle'),
            })}
          </ResponsiveModal.Description>
        </ResponsiveModal.Header>

        <div className="space-y-6">
          <div className="space-y-2.5">
            <label className="text-sm font-semibold text-foreground">
              {t('article.shareLink')}
            </label>
            <div className="relative flex items-center gap-2">
              <Input
                value={url}
                readOnly
                className="pr-24 font-mono text-xs border-border focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <Button
                size="sm"
                variant={copySuccess ? 'default' : 'outline'}
                className="absolute right-1.5 h-7 px-2.5 gap-1.5 shrink-0"
                onClick={handleCopyLink}
                disabled={!url}
              >
                {copySuccess ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span className="text-xs">{t('article.copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="text-xs">{t('article.copyLink')}</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {shareTargets.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">
                  {t('article.shareOnSocial')}
                </label>
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {sharePage + 1} / {totalPages}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => setSharePage((prev) => Math.max(0, prev - 1))}
                        disabled={sharePage === 0}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() =>
                          setSharePage((prev) => Math.min(totalPages - 1, prev + 1))
                        }
                        disabled={sharePage === totalPages - 1}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {currentPageItems.map((target) => {
                  const Icon = target.icon
                  return (
                    <Button
                      key={target.label}
                      variant="outline"
                      className="h-auto justify-start gap-3 p-3.5 hover:bg-accent/50 transition-colors overflow-hidden"
                      onClick={() => handleExternalShare(target.href)}
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-muted">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left overflow-hidden">
                        <span className="text-sm font-medium leading-tight truncate w-full">
                          {target.label}
                        </span>
                        <span className="text-xs text-muted-foreground leading-tight truncate w-full">
                          {target.description}
                        </span>
                      </div>
                    </Button>
                  )
                })}
              </div>
            </div>
          )}

          {canUseNativeShare && (
            <div className="space-y-2.5">
              <label className="text-sm font-semibold text-foreground">
                {t('article.deviceSharing')}
              </label>
              <Button
                variant="outline"
                className="w-full h-auto justify-start gap-3 p-3.5 hover:bg-accent/50 transition-colors overflow-hidden"
                onClick={handleNativeShare}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-muted">
                  <Share2 className="h-4 w-4" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left overflow-hidden">
                  <span className="text-sm font-medium leading-tight truncate w-full">
                    {t('article.shareViaDevice')}
                  </span>
                  <span className="text-xs text-muted-foreground leading-tight truncate w-full">
                    {t('article.useDeviceSharing')}
                  </span>
                </div>
              </Button>
            </div>
          )}
        </div>
      </ResponsiveModal.Content>
    </ResponsiveModal>
  )
}
