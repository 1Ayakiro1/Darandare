import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Share2,
  MoreHorizontal,
  Pin,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';
import { reactToPost } from '@/api/posts';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Post } from '@/types/post';

interface PostCardProps {
  post: Post;
  onUpdate?: (post: Post) => void;
}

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

export function PostCard({ post, onUpdate }: PostCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [expanded, setExpanded] = useState(false);
  const [isReacting, setIsReacting] = useState(false);
  const [localPost, setLocalPost] = useState(post);

  const displayContent = expanded
    ? localPost.content
    : localPost.content.length > 280
      ? localPost.content.slice(0, 280) + '...'
      : localPost.content;

  const needsTruncation = localPost.content.length > 280;

  const handleReaction = async (reaction: 'like' | 'dislike') => {
    if (!user || isReacting) return;
    setIsReacting(true);
    try {
      const result = await reactToPost(localPost.id, reaction);
      const newReaction =
        result.action === 'removed'
          ? null
          : (reaction as 'like' | 'dislike');
      const updated = {
        ...localPost,
        likes_count: result.likes_count,
        dislikes_count: result.dislikes_count,
        user_reaction: newReaction,
      };
      setLocalPost(updated);
      onUpdate?.(updated);
    } catch {
      // silently fail
    } finally {
      setIsReacting(false);
    }
  };

  // Display name: username (site-chosen name) > nickname (auto-generated) > 'User'
  const authorName = localPost.author.username || localPost.author.nickname || 'User';
  const authorInitial = authorName[0]?.toUpperCase() || '?';

  return (
    <Card className="group border border-border/60 bg-surface-subtle transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10">
      <CardContent className="p-4">
        {/* Author row */}
        <div className="mb-3 flex items-start gap-3">
          <Avatar
            className="h-9 w-9 cursor-pointer shrink-0"
            onClick={() => navigate(`/profile/${localPost.author.id}`)}
          >
            <AvatarImage
              src={normalizeR2Url(localPost.author.avatar_url || '') ?? undefined}
              alt={authorName}
            />
            <AvatarFallback className="text-xs">{authorInitial}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col">
            {/* First line: name · time */}
            <div className="flex items-center gap-1.5">
              <button
                className="truncate text-sm font-medium hover:underline"
                onClick={() => navigate(`/profile/${localPost.author.id}`)}
              >
                {authorName}
              </button>
              <span className="text-xs text-muted-foreground shrink-0">·</span>
              <span className="text-xs text-muted-foreground shrink-0">
                {timeAgo(localPost.published_at, t)}
              </span>
            </div>
            {/* Second line: @tag */}
            {localPost.author.tag && (
              <span className="text-xs text-muted-foreground">@{localPost.author.tag}</span>
            )}
          </div>
          {localPost.is_pinned && (
            <Pin className="h-3.5 w-3.5 text-primary shrink-0" />
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 shrink-0">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>

        {/* Title (optional) */}
        {localPost.title && (
          <h3
            className="mb-2 cursor-pointer text-base font-semibold leading-snug hover:underline"
            onClick={() => navigate(`/community/posts/${localPost.id}`)}
          >
            {localPost.title}
          </h3>
        )}

        {/* Content */}
        <div
          className="cursor-pointer text-sm leading-relaxed text-foreground/90"
          onClick={() => navigate(`/community/posts/${localPost.id}`)}
        >
          <p className="whitespace-pre-wrap">{displayContent}</p>
          {needsTruncation && !expanded && (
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

        {/* Image (optional) */}
        {localPost.image_url && (
          <div className="mt-3 overflow-hidden rounded-[var(--radius-lg)]">
            <img
              src={normalizeR2Url(localPost.image_url || '') ?? undefined}
              alt=""
              className="max-h-80 w-full object-cover"
              loading="lazy"
            />
          </div>
        )}

        {/* Tags */}
        {localPost.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {localPost.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="cursor-pointer text-xs"
                onClick={() => navigate(`/community/posts?tag=${tag}`)}
              >
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Actions bar */}
        <div className="-mb-1 mt-3 flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'h-8 gap-1.5 px-2 text-xs',
              localPost.user_reaction === 'like' && 'text-primary'
            )}
            onClick={() => handleReaction('like')}
            disabled={!user || isReacting}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            {localPost.likes_count > 0 && localPost.likes_count}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'h-8 gap-1.5 px-2 text-xs',
              localPost.user_reaction === 'dislike' && 'text-destructive'
            )}
            onClick={() => handleReaction('dislike')}
            disabled={!user || isReacting}
          >
            <ThumbsDown className="h-3.5 w-3.5" />
            {localPost.dislikes_count > 0 && localPost.dislikes_count}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2 text-xs"
            onClick={() => navigate(`/community/posts/${localPost.id}`)}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {localPost.comments_count > 0 && localPost.comments_count}
          </Button>
          <div className="flex-1" />
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-xs">
            <Share2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
