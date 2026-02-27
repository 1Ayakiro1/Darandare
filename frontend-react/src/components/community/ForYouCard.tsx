/**
 * Card for a single For You feed item (article, post, or discussion).
 * Shows type badge, realm badge, title, snippet, author, stats; links to detail page.
 */
import { useNavigate } from 'react-router';
import { FileText, MessageSquare, MessageCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { ForYouItem, ForYouItemType } from '@/types/forYou';
import { DEFAULT_REALM_SLUG } from '@/lib/realms';

interface ForYouCardProps {
  item: ForYouItem;
  realmSlug: string;
}

const typeConfig: Record<ForYouItemType, { icon: typeof FileText; labelKey: string }> = {
  article: { icon: FileText, labelKey: 'forYou.typeArticle' },
  post: { icon: MessageSquare, labelKey: 'forYou.typePost' },
  discussion: { icon: MessageCircle, labelKey: 'forYou.typeDiscussion' },
};

function getDetailPath(realmSlug: string, type: ForYouItemType, id: string): string {
  const segment = type === 'article' ? 'articles' : type === 'post' ? 'posts' : 'discussions';
  return `/${realmSlug}/community/${segment}/${id}`;
}

export function ForYouCard({ item, realmSlug }: ForYouCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const config = typeConfig[item.type];
  const Icon = config.icon;
  const displayName = item.author?.nickname || item.author?.username || 'User';
  const initial = displayName[0]?.toUpperCase() || '?';
  const path = getDetailPath(realmSlug, item.type, item.id);

  return (
    <Card
      className={cn(
        'group cursor-pointer border border-border/60 bg-surface-subtle transition-all duration-300',
        'hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10'
      )}
      onClick={() => navigate(path)}
    >
      <CardContent className="p-4">
        <div className="flex gap-3">
          {item.previewImageUrl && (
            <div className="shrink-0 w-20 h-20 rounded-md overflow-hidden bg-muted">
              <img
                src={normalizeR2Url(item.previewImageUrl) ?? item.previewImageUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="secondary" className="text-xs gap-1">
                <Icon className="h-3 w-3" />
                {t(config.labelKey)}
              </Badge>
              {realmSlug !== DEFAULT_REALM_SLUG && (
                <Badge variant="outline" className="text-xs capitalize">
                  {realmSlug}
                </Badge>
              )}
            </div>
            <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary">
              {item.title || t('forYou.untitled')}
            </h3>
            {item.snippet && (
              <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{item.snippet}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={normalizeR2Url(item.author?.avatar_url ?? '') ?? undefined} alt={displayName} />
                <AvatarFallback className="text-xs">{initial}</AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground truncate">{displayName}</span>
              <span className="text-xs text-muted-foreground">
                {item.likesCount > 0 && `♥ ${item.likesCount}`}
                {(item.likesCount > 0 && item.commentsCount > 0) && ' · '}
                {item.commentsCount > 0 && `💬 ${item.commentsCount}`}
                {(item.views > 0 && (item.likesCount > 0 || item.commentsCount > 0)) && ' · '}
                {item.views > 0 && `👁 ${item.views}`}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
