/**
 * Blog card for catalog list: banner, overlapping avatar, name, @slug, description, subscribers.
 * Matches DTF-style channel cards, adapted to site tokens (surface-subtle, radius-md).
 */
import { Link } from 'react-router';
import { useTranslation } from '@/hooks/useTranslation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper';
import { cn } from '@/lib/utils';
import type { Blog } from '@/types/blog';

const AVATAR_SIZE = 56;
const AVATAR_OVERLAP = 24;

export interface BlogCatalogCardProps {
  blog: Blog;
  to: string;
  className?: string;
}

export function BlogCatalogCard({ blog, to, className }: BlogCatalogCardProps) {
  const { t } = useTranslation();
  const initial = blog.name?.[0]?.toUpperCase() ?? '?';
  const bannerSrc = blog.banner_url ? getR2ImageSrcForBlog(blog.banner_url) ?? null : null;

  return (
    <Link
      to={to}
      className={cn(
        'group flex flex-col overflow-hidden rounded-[var(--radius-md)] border-0 bg-surface-subtle shadow-none min-h-0',
        'transition-colors hover:bg-surface-hover/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2',
        className
      )}
    >
      {/* Banner: full width, 16/9 aspect (same as blog page) */}
      <div
        className="relative w-full shrink-0 overflow-hidden aspect-video bg-muted"
        aria-hidden
      >
        {bannerSrc ? (
          <img
            src={bannerSrc}
            alt=""
            className="h-full w-full object-contain"
          />
        ) : null}
      </div>

      {/* Content: avatar overlaps banner, then name / handle / description / subscribers; flex-1 so equal-height cards in grid fill row */}
      <div
        className="relative flex flex-1 flex-col min-h-0 bg-surface-subtle px-4 pb-4 pt-0 transition-colors group-hover:bg-surface-hover/60"
        style={{ marginTop: -AVATAR_OVERLAP }}
      >
        <div className="flex gap-3">
          <Avatar
            className="h-14 w-14 shrink-0 rounded-full border-2 border-background"
            style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
          >
            <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? undefined} alt={blog.name} />
            <AvatarFallback className="rounded-full text-lg font-medium">{initial}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 pt-1">
            <h3 className="font-semibold text-foreground truncate">{blog.name}</h3>
            <p className="text-sm text-muted-foreground truncate">@{blog.slug}</p>
            {blog.description ? (
              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{blog.description}</p>
            ) : null}
            {blog.subscribers_count != null && (
              <p className="mt-1 text-sm text-muted-foreground">
                {blog.subscribers_count.toLocaleString()} {t('blog.subscribers')}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
