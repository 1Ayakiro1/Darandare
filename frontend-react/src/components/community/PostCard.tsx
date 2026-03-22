import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router';
import { useCommunityBasePath, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { useAdminRole } from '@/hooks/useAdminRole';
import { getProfilePath } from '@/lib/realms';
import {
  ChatCircle,
  Share,
  DotsThree,
  PushPin,
  Bell,
  Image,
  PencilSimple,
  Trash,
  Flag,
  Copy,
  ArrowSquareOut,
} from '@phosphor-icons/react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ReactionBar } from '@/components/ReactionBar';
import { HubCardPopover } from '@/components/community/HubCardPopover';
import { UserCardPopover } from '@/components/community/UserCardPopover';
import { useTranslation } from '@/hooks/useTranslation';
import { getHubDisplayName } from '@/lib/hub-i18n';
import { useAuthStore } from '@/stores/authStore';
import { deletePost } from '@/api/posts';
import { usePostReactionMutation } from '@/hooks/usePostReactionMutation';
import { getR2ImageSrc, getR2ImageSrcForBlog } from '@/lib/r2-url-helper';
import { toast } from 'sonner';
import type { Post } from '@/types/post';

export interface PostCardReportTarget {
  type: 'post';
  id: string;
  label?: string;
}

interface PostCardProps {
  post: Post;
  onUpdate?: (post: Post) => void;
  /** Subscribed hub IDs (to show Subscribe only for unsubscribed hubs) */
  subscribedHubIds?: string[];
  /** Called when user clicks Subscribe to hub */
  onSubscribeToHub?: (hub: { id: string; name: string; slug: string }) => void;
  /** Show "You're subscribed" badge when post is from a blog the user is subscribed to */
  isFromSubscribedBlog?: boolean;
  /** When set (e.g. on For You page), use for community links and profile path instead of route realm */
  realmSlugOverride?: string;
  /** When true, show full content without truncation and no "Show more" */
  defaultExpanded?: boolean;
  /** When true, card is on post detail page; do not navigate to post on click */
  detailView?: boolean;
  /** When parent already knows (e.g. PostDetailPage with blog loaded), pass to avoid relying on post.blog.owner_id */
  isBlogOwnerOverride?: boolean;
  /** Called when user chooses Report; parent should open ReportDialog with target */
  onReport?: (target: PostCardReportTarget) => void;
  /** Called after post is deleted (e.g. invalidate queries, redirect) */
  onDeleted?: () => void;
}

export function PostCard({
  post,
  onUpdate,
  subscribedHubIds = [],
  onSubscribeToHub,
  isFromSubscribedBlog,
  realmSlugOverride,
  defaultExpanded = false,
  detailView = false,
  isBlogOwnerOverride,
  onReport,
  onDeleted,
}: PostCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const routeCommunityBase = useCommunityBasePath();
  const routeRealmSlug = useRealmSlugOrDefault();
  const realmSlug = realmSlugOverride ?? routeRealmSlug;
  const communityBase = realmSlugOverride != null ? `/${realmSlugOverride}/community` : routeCommunityBase;
  const user = useAuthStore((s) => s.user);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [localPost, setLocalPost] = useState(post);
  const [postImageError, setPostImageError] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const reactMutation = usePostReactionMutation(localPost.id, {
    currentPost: localPost,
    realmSlug,
  });

  // Sync from parent when query cache updates (e.g. after reaction mutation)
  useEffect(() => {
    setLocalPost(post);
  }, [post]);

  const { isAdmin, isModerator } = useAdminRole();
  const isBlogOwner =
    isBlogOwnerOverride ??
    (!!user && !!localPost.blog?.owner_id && String(user.id) === String(localPost.blog.owner_id));
  const canManagePost = isBlogOwner || isAdmin || isModerator;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${communityBase}/posts/${localPost.id}`
      : `${communityBase}/posts/${localPost.id}`;

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({ url: shareUrl, title: localPost.title || localPost.content.slice(0, 80) })
        .catch(() => {
          navigator.clipboard?.writeText(shareUrl).then(() => toast.success(t('common.copied')));
        });
    } else {
      navigator.clipboard?.writeText(shareUrl).then(() => toast.success(t('common.copied')));
    }
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard?.writeText(shareUrl).then(() => toast.success(t('common.copied')));
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (localPost.blog) {
      navigate(`${communityBase}/blogs/${localPost.blog.slug}`, {
        state: { editPostId: localPost.id },
      });
    }
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await deletePost(localPost.id);
      toast.success(t('common.success'));
      setDeleteConfirmOpen(false);
      onDeleted?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReport = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onReport?.({
      type: 'post',
      id: localPost.id,
      label: localPost.title || localPost.content.slice(0, 50),
    });
  };

  // Reset image error when post (or its image_url) changes
  useEffect(() => {
    setPostImageError(false);
  }, [localPost.id, localPost.image_url]);

  // Sync comments_count from server when parent refetches (e.g. after adding a comment)
  useEffect(() => {
    const serverCount = post.comments_count ?? 0;
    setLocalPost((prev) =>
      (prev.comments_count ?? 0) !== serverCount ? { ...prev, comments_count: serverCount } : prev
    );
  }, [post.comments_count]);

  const showFullContent = expanded || defaultExpanded;
  const displayContent = showFullContent
    ? localPost.content
    : localPost.content.length > 280
      ? localPost.content.slice(0, 280) + '...'
      : localPost.content;

  const needsTruncation = !defaultExpanded && localPost.content.length > 280;

  const goToPost = () => {
    if (detailView) return;
    navigate(`${communityBase}/posts/${localPost.id}`, {
      state: { post: localPost, isFromSubscribedBlog },
    });
  };

  const handleReaction = (code: string) => {
    if (!user) return;
    reactMutation.mutate(
      { reaction: code },
      {
        onError: (e) => {
          toast.error(e instanceof Error ? e.message : t('common.error'));
        },
      }
    );
  };

  // Display name: username (site-chosen name) > nickname (auto-generated) > 'User'
  const authorName = localPost.author.username || localPost.author.nickname || 'User';
  const authorInitial = authorName[0]?.toUpperCase() || '?';

  const formatRelativeTime = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffInMs = now.getTime() - past.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
    const diffInMonths = Math.floor(diffInDays / 30);
    const diffInYears = Math.floor(diffInDays / 365);
    if (diffInMinutes < 1) return t('time.justNow');
    if (diffInMinutes < 60) return t('time.minutesAgo', { count: diffInMinutes });
    if (diffInHours < 24) return t('time.hoursAgo', { count: diffInHours });
    if (diffInDays < 30) return t('time.daysAgo', { count: diffInDays });
    if (diffInMonths < 12) return t('time.monthsAgo', { count: diffInMonths });
    return t('time.yearsAgo', { count: diffInYears });
  };

  const publishedAt = localPost.published_at || localPost.created_at;

  return (
    <Card className="group relative flex-1 min-w-0 rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-colors duration-150 cursor-pointer hover:bg-surface-hover/60 active:scale-[0.99] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 overflow-visible" style={{ borderRadius: 'var(--radius-md)' }}>
      <CardContent className="p-4">
        {/* Blog/author name, publication date, then image and content */}
        <div className="mb-3 flex items-start gap-3">
          {localPost.blog ? (
            <>
              <Avatar
                className="h-9 w-9 cursor-pointer shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`${communityBase}/blogs/${localPost.blog!.slug}`);
                }}
              >
                <AvatarImage
                  src={getR2ImageSrcForBlog(localPost.blog.avatar_url) ?? undefined}
                  alt={localPost.blog.name}
                />
                <AvatarFallback className="text-xs">{localPost.blog.name[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col">
                <button
                  className="truncate text-sm font-medium hover:underline text-left w-fit max-w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`${communityBase}/blogs/${localPost.blog!.slug}`);
                  }}
                >
                  {localPost.blog.name}
                </button>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 min-w-0">
                  <span className="text-xs text-muted-foreground shrink-0">{formatRelativeTime(publishedAt)}</span>
                  {realmSlugOverride && (
                    <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 font-medium text-muted-foreground shrink-0">
                      {t(`realms.${realmSlugOverride}`)}
                    </Badge>
                  )}
                  {isFromSubscribedBlog && (
                    <Badge variant="secondary" className="text-[10px] font-medium px-1.5 py-0 rounded-[var(--radius-sm)] bg-primary/5 text-primary border-0 hover:bg-primary/10 shrink-0">
                      {t('blog.subscribedBadge')}
                    </Badge>
                  )}
                </div>
              </div>
            </>
          ) : (
            <UserCardPopover
              user={{
                id: String(localPost.author.id),
                username: authorName,
                nickname: localPost.author.nickname ?? undefined,
                tag: localPost.author.tag ?? undefined,
                avatar: localPost.author.avatar_url ?? undefined,
              }}
              className="flex min-w-0 flex-1 items-start gap-3"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Avatar
                  className="h-9 w-9 cursor-pointer shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(getProfilePath(realmSlug, String(localPost.author.id)));
                  }}
                >
                  <AvatarImage
                    src={getR2ImageSrc(localPost.author.avatar_url || '') ?? undefined}
                    alt={authorName}
                  />
                  <AvatarFallback className="text-xs">{authorInitial}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col">
                  <button
                    className="truncate text-sm font-medium hover:underline text-left w-fit max-w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(getProfilePath(realmSlug, String(localPost.author.id)));
                    }}
                  >
                    {authorName}
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5 min-w-0">
                    <span className="text-xs text-muted-foreground shrink-0">{formatRelativeTime(publishedAt)}</span>
                    {realmSlugOverride && (
                      <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 font-medium text-muted-foreground shrink-0">
                        {t(`realms.${realmSlugOverride}`)}
                      </Badge>
                    )}
                    {isFromSubscribedBlog && (
                      <Badge variant="secondary" className="text-[10px] font-medium px-1.5 py-0 rounded-[var(--radius-sm)] bg-primary/5 text-primary border-0 hover:bg-primary/10 shrink-0">
                        {t('blog.subscribedBadge')}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </UserCardPopover>
          )}
          {localPost.is_pinned && (
            <PushPin size={14} className="text-primary shrink-0" />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 shrink-0"
                onClick={(e) => e.stopPropagation()}
                aria-label={t('post.actions')}
              >
                <DotsThree size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={handleShare}>
                <Share size={16} className="mr-2" />
                {t('common.share')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleCopyLink}>
                <Copy className="mr-2 h-4 w-4" />
                {t('post.copyLink')}
              </DropdownMenuItem>
              {!detailView && (
                <DropdownMenuItem onSelect={() => goToPost()}>
                  <ArrowSquareOut size={16} className="mr-2" />
                  {t('post.openPost')}
                </DropdownMenuItem>
              )}
              {canManagePost && localPost.blog && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={handleEdit}>
                    <PencilSimple size={16} className="mr-2" />
                    {t('post.edit')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={(e) => {
                      e.preventDefault();
                      setDeleteConfirmOpen(true);
                    }}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash size={16} className="mr-2" />
                    {t('post.delete')}
                  </DropdownMenuItem>
                </>
              )}
              {user && !canManagePost && (                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={handleReport} className="text-destructive focus:text-destructive">
                    <Flag className="mr-2 h-4 w-4" />
                    {t('profile.report')}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Image right after channel name (Telegram/Habr style); placeholder on 404/CORS */}
        {localPost.image_url && (
          <div
            className="mb-3 overflow-hidden rounded-[var(--radius-lg)] bg-muted/50 min-h-[120px] flex items-center justify-center cursor-pointer"
            onClick={goToPost}
          >
            {postImageError ? (
              <span className="flex flex-col items-center gap-1.5 text-muted-foreground py-8" aria-hidden>
                <Image size={40} className="opacity-60" />
                <span className="text-xs">{t('common.imageUnavailable')}</span>
              </span>
            ) : (
              <img
                src={getR2ImageSrc(localPost.image_url || '') ?? undefined}
                alt=""
                className="w-full max-w-full h-auto"
                loading="lazy"
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                onError={() => setPostImageError(true)}
              />
            )}
          </div>
        )}

        {/* Title (optional) */}
        {localPost.title && (
          <h3
            className="mb-2 cursor-pointer text-base font-semibold leading-snug hover:underline"
            onClick={goToPost}
          >
            {localPost.title}
          </h3>
        )}

        {/* Content: no overflow clip so long text is fully visible (card uses overflow-visible) */}
        <div
          className="cursor-pointer text-sm leading-relaxed text-foreground/90 min-h-0 break-words"
          onClick={goToPost}
        >
          <p className="whitespace-pre-wrap break-words">{displayContent}</p>
          {needsTruncation && !showFullContent && (
            <button
              className="mt-1 text-xs font-medium text-primary hover:underline"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(true);
              }}
            >
              {t('common.showMore')}
            </button>
          )}
        </div>

        {/* Tags */}
        {localPost.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {localPost.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="cursor-pointer text-xs"
                onClick={() => navigate(`${communityBase}/posts?tag=${tag}`)}
              >
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Hubs + Subscribe */}
        {localPost.hubs && localPost.hubs.length > 0 && (
          <div
            className="mt-3 flex flex-wrap items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {localPost.hubs.map((hub) => {
              const isSubscribed = subscribedHubIds.includes(hub.id);
              return (
                <span key={hub.id} className="inline-flex items-center gap-1">
                  <HubCardPopover hub={hub}>
                    <Link
                      to={`${communityBase}/hubs/${hub.slug}`}
                      className="inline-flex items-center border px-2.5 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] border-border hover:bg-muted"
                    >
                      {getHubDisplayName(hub, t)}
                    </Link>
                  </HubCardPopover>
                  {onSubscribeToHub && !isSubscribed && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 min-h-[44px] min-w-[44px] px-2 text-xs gap-1"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onSubscribeToHub(hub);
                      }}
                      aria-label={t('feedSettings.subscribeTo', { name: getHubDisplayName(hub, t) })}
                    >
                      <Bell className="h-3 w-3" />
                      {t('feedSettings.subscribe')}
                    </Button>
                  )}
                </span>
              );
            })}
          </div>
        )}

        {/* Actions bar: reactions + comments only (share moved to ⋯ menu) */}
        <div className="-mb-1 mt-3 flex items-center gap-1 flex-wrap" onClick={(e) => e.stopPropagation()}>
          <ReactionBar
            userReaction={localPost.user_reaction ?? null}
            reactionCounts={localPost.reaction_counts}
            onReact={handleReaction}
            disabled={!user || reactMutation.isPending}
          />
          <Button
            variant="ghost"
            size="sm"
            className="h-8 min-w-[44px] gap-1.5 px-2 text-xs shrink-0"
            onClick={detailView ? () => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' }) : goToPost}
            aria-label={t('post.commentsCount', { count: localPost.comments_count ?? 0 })}
          >
            <ChatCircle size={14} className="shrink-0" aria-hidden />
            <span>{localPost.comments_count ?? 0}</span>
          </Button>
        </div>
      </CardContent>
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('post.deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('post.deleteConfirmDescription')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteConfirm();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? t('common.deleting') : t('post.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
