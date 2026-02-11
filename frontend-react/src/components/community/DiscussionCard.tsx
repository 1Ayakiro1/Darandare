import { useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  HelpCircle,
  BarChart3,
  CheckCircle2,
  Lock,
  Eye,
  Clock,
  Pin,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Discussion } from '@/types/discussion';

interface DiscussionCardProps {
  discussion: Discussion;
}

const typeIcons = {
  discussion: MessageSquare,
  question: HelpCircle,
  poll: BarChart3,
} as const;

const statusConfig = {
  open: { color: 'bg-green-500/10 text-green-600 dark:text-green-400', label: 'discussion.statusOpen' },
  resolved: { color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', label: 'discussion.statusResolved' },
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

export function DiscussionCard({ discussion }: DiscussionCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const TypeIcon = typeIcons[discussion.type] || MessageSquare;
  const status = statusConfig[discussion.status] || statusConfig.open;
  const authorInitial = (discussion.author.nickname || '?')[0]?.toUpperCase();

  const contentPreview =
    discussion.content.length > 150
      ? discussion.content.slice(0, 150) + '...'
      : discussion.content;

  return (
    <Card
      className="group cursor-pointer border-border/50 transition-colors hover:border-border"
      onClick={() => navigate(`/discussion/${discussion.id}`)}
    >
      <CardContent className="p-4">
        <div className="flex gap-3">
          {/* Type icon */}
          <div className="flex flex-col items-center gap-1 pt-0.5">
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg',
                discussion.type === 'question' && 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                discussion.type === 'poll' && 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
                discussion.type === 'discussion' && 'bg-primary/10 text-primary'
              )}
            >
              <TypeIcon className="h-4.5 w-4.5" />
            </div>
          </div>

          {/* Content */}
          <div className="min-w-0 flex-1">
            {/* Title + status */}
            <div className="mb-1 flex items-start gap-2">
              <h3 className="flex-1 text-sm font-semibold leading-snug group-hover:underline">
                {discussion.is_pinned && <Pin className="mr-1 inline h-3.5 w-3.5 text-primary" />}
                {discussion.title}
              </h3>
              <Badge
                variant="secondary"
                className={cn('shrink-0 text-[10px] font-medium', status.color)}
              >
                {discussion.status === 'resolved' && (
                  <CheckCircle2 className="mr-0.5 h-3 w-3" />
                )}
                {discussion.status === 'closed' && (
                  <Lock className="mr-0.5 h-3 w-3" />
                )}
                {t(status.label)}
              </Badge>
            </div>

            {/* Content preview */}
            <p className="mb-2 text-xs leading-relaxed text-muted-foreground line-clamp-2">
              {contentPreview}
            </p>

            {/* Tags */}
            {discussion.tags.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1">
                {discussion.tags.slice(0, 4).map((tag) => (
                  <Badge key={tag} variant="outline" className="text-[10px]">
                    #{tag}
                  </Badge>
                ))}
                {discussion.tags.length > 4 && (
                  <Badge variant="outline" className="text-[10px]">
                    +{discussion.tags.length - 4}
                  </Badge>
                )}
              </div>
            )}

            {/* Meta row */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Avatar className="h-4 w-4">
                  <AvatarImage
                    src={normalizeR2Url(discussion.author.avatar_url || '') ?? undefined}
                    alt={discussion.author.nickname}
                  />
                  <AvatarFallback className="text-[8px]">{authorInitial}</AvatarFallback>
                </Avatar>
                <span className="truncate">
                  {discussion.author.nickname || discussion.author.tag || 'User'}
                </span>
              </div>
              <span className="flex items-center gap-0.5">
                <MessageSquare className="h-3 w-3" />
                {discussion.replies_count}
              </span>
              <span className="flex items-center gap-0.5">
                <Eye className="h-3 w-3" />
                {discussion.views}
              </span>
              {discussion.last_reply_at && (
                <span className="flex items-center gap-0.5">
                  <Clock className="h-3 w-3" />
                  {timeAgo(discussion.last_reply_at, t)}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
