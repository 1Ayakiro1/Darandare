import { Link, useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { useDiscussionReactionMutation } from '@/hooks/useDiscussionReactionMutation';
import { UserCardPopover } from '@/components/community/UserCardPopover';
import {
  ChatCircle,
  CheckCircle,
  Lock,
  Eye,
  PushPin,
} from '@phosphor-icons/react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ReactionBar } from '@/components/ReactionBar';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Discussion } from '@/types/discussion';

interface DiscussionCardProps {
  discussion: Discussion;
  /** Called when user selects a reaction; optional (e.g. when not authenticated) */
  onReact?: (discussionId: string, code: string) => void | Promise<void>;
  /** When true, reaction buttons are disabled (e.g. not logged in) */
  reactionsDisabled?: boolean;
  /** When set (e.g. on For You page), use for community links instead of route realm */
  realmSlugOverride?: string;
}

const statusConfig = {
  open: { color: 'bg-primary/5 text-primary', label: 'discussion.statusOpen' },
  resolved: { color: 'bg-primary/5 text-primary', label: 'discussion.statusResolved' },
  closed: { color: 'bg-muted text-muted-foreground', label: 'discussion.statusClosed' },
} as const;

function timeAgo(dateStr: string, t: (key: string) => string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return t('common.justNow');
  if (diff < 3600) return `${Math.floor(diff / 60)}${t('common.minuteShort')}`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}${t('common.hourShort')}`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}${t('common.dayShort')}`;
  return new Date(dateStr).toLocaleDateString();
}

export function DiscussionCard({
  discussion,
  onReact,
  reactionsDisabled = true,
  realmSlugOverride,
}: DiscussionCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const routeCommunityBase = useCommunityBasePath();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const communityBase = realmSlugOverride != null ? `/${realmSlugOverride}/community` : routeCommunityBase;

  const reactMutation = useDiscussionReactionMutation(discussion.id, {
    currentDiscussion: discussion,
    realmId,
  });

  const handleReact = (code: string) => {
    reactMutation.mutate(
      { reaction: code },
      {
        onSuccess: () => {
          onReact?.(discussion.id, code);
        },
      }
    );
  };

  const status = statusConfig[discussion.status] || statusConfig.open;
  const authorName =
    discussion.author.username || discussion.author.nickname || 'User';
  const authorInitial = authorName[0]?.toUpperCase() || '?';

  const contentPreview =
    discussion.content.length > 150
      ? discussion.content.slice(0, 150) + '...'
      : discussion.content;

  return (
    <Card
      className="group relative flex-1 min-w-0 overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none transition-colors duration-150 cursor-pointer hover:bg-surface-hover/60 active:scale-[0.99] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
      style={{ borderRadius: 'var(--radius-md)' }}
      tabIndex={0}
      role="article"
      aria-label={discussion.title}
      onClick={() => navigate(`${communityBase}/discussions/${discussion.id}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`${communityBase}/discussions/${discussion.id}`);
        }
      }}
    >
      <CardContent className="p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:gap-4">
          {/* Author row */}
          <UserCardPopover
            user={{
              id: discussion.author.id,
              username: authorName,
              nickname: discussion.author.nickname ?? undefined,
              tag: discussion.author.tag ?? undefined,
              avatar: discussion.author.avatar_url ?? undefined,
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Link
                to={getProfilePath(realmSlug, discussion.author.id)}
                onClick={(e) => e.stopPropagation()}
                className="shrink-0 rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                <Avatar className="h-9 w-9 shrink-0 rounded-[var(--radius-sm)] border border-border/60 bg-muted overflow-hidden">
                  <AvatarImage
                    src={normalizeR2Url(discussion.author.avatar_url || '') ?? undefined}
                    alt={authorName}
                  />
                  <AvatarFallback className="text-xs rounded-[var(--radius-sm)]">
                    {authorInitial}
                  </AvatarFallback>
                </Avatar>
              </Link>
              <Link
                to={getProfilePath(realmSlug, discussion.author.id)}
                onClick={(e) => e.stopPropagation()}
                className="min-w-0 flex-1 no-underline text-inherit"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground truncate leading-tight">
                    {authorName}
                  </span>
                  <span className="text-xs text-muted-foreground leading-tight">
                    {timeAgo(discussion.created_at, t)}
                    {discussion.author.tag && (
                      <> · @{discussion.author.tag}</>
                    )}
                  </span>
                </div>
              </Link>
            </div>
          </UserCardPopover>

          {/* Content */}
          <div className="min-w-0 space-y-2 sm:space-y-2.5">

            {/* Title + status */}
            <div className="flex items-start gap-2 min-w-0">
              {realmSlugOverride && (
                <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 font-medium text-muted-foreground shrink-0">
                  {t(`realms.${realmSlugOverride}`)}
                </Badge>
              )}
              <h3 className="flex-1 text-sm sm:text-base font-semibold leading-snug line-clamp-2 group-hover:text-primary transition-colors break-words overflow-wrap-anywhere">
                {discussion.is_pinned && (
                  <PushPin size={14} className="mr-1.5 inline text-primary shrink-0" />
                )}
                {discussion.title}
              </h3>
              {discussion.status !== 'open' && (
                <Badge
                  variant="secondary"
                  className={cn('shrink-0 text-[10px] font-medium', status.color)}
                >
                  {discussion.status === 'resolved' && (
                    <CheckCircle size={12} className="mr-0.5" />
                  )}
                  {discussion.status === 'closed' && (
                    <Lock className="mr-0.5 h-3 w-3" />
                  )}
                  {t(status.label)}
                </Badge>
              )}
            </div>

            {/* Content preview */}
            <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground line-clamp-2 break-words overflow-wrap-anywhere">
              {contentPreview}
            </p>

            {/* Tags */}
            {discussion.tags.length > 0 && (
              <div className="flex items-start gap-1.5 flex-wrap">
                {discussion.tags.slice(0, 4).map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="rounded-[var(--radius-xs)] text-[10px] px-2 py-0.5 font-semibold bg-primary/5 text-primary cursor-pointer transition-all duration-200 hover:bg-primary/10 hover:ring-1 hover:ring-primary/30"
                    style={{
                      wordBreak: 'break-word',
                      overflowWrap: 'anywhere',
                      maxWidth: '100%',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`${communityBase}/discussions?tag=${encodeURIComponent(tag)}`);
                    }}
                  >
                    #{tag}
                  </Badge>
                ))}
                {discussion.tags.length > 4 && (
                  <Badge
                    variant="secondary"
                    className="rounded-[var(--radius-xs)] text-[10px] px-2 py-0.5 font-semibold bg-surface-hover text-muted-foreground"
                  >
                    +{discussion.tags.length - 4}
                  </Badge>
                )}
              </div>
            )}

            {/* Reactions + meta in one row (ReactionBar left, stats right) */}
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-0.5">
              <div onClick={(e) => e.stopPropagation()} className="min-w-0 flex-1">
                <ReactionBar
                  userReaction={discussion.user_reaction ?? null}
                  reactionCounts={discussion.reaction_counts}
                  onReact={handleReact}
                  disabled={reactionsDisabled || reactMutation.isPending}
                />
              </div>
              <div className="flex items-center gap-3 text-[11px] sm:text-xs text-muted-foreground/90 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <ChatCircle size={14} className="shrink-0" />
                  <span>{discussion.replies_count}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-medium">{discussion.views}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
