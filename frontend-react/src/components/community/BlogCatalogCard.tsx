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
        'transition-all duration-150 hover:bg-surface-hover/60 active:scale-[0.99] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2',
        className
      )}
    >
      {/* Banner: Fixed aspect ratio container (16:9 to match cropper), object-contain ensures no cropping */}
      <div
        className="relative w-full shrink-0 overflow-hidden aspect-[16/9] bg-muted flex items-center justify-center"
        aria-hidden
      >
        {bannerSrc ? (
          <img
            src={bannerSrc}
            alt=""
            className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : null}
      </div>

      {/* Content: avatar overlaps banner, then name / handle / description / subscribers; flex-1 so equal-height cards in grid fill row */}
      <div className="relative flex flex-1 flex-col min-h-0 bg-surface-subtle px-4 pb-4 transition-colors group-hover:bg-surface-hover/60">
        <div className="flex items-end justify-start gap-3">
          <Avatar
            className="shrink-0 rounded-[var(--radius-md)] border-4 border-surface-subtle bg-muted z-10 transition-colors group-hover:border-primary"
            style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, marginTop: -AVATAR_OVERLAP }}
          >
            <AvatarImage src={getR2ImageSrcForBlog(blog.avatar_url) ?? undefined} alt={blog.name} />
            <AvatarFallback className="rounded-[var(--radius-md)] text-lg font-medium">{initial}</AvatarFallback>
          </Avatar>
          
          {blog.subscribers_count != null && (
            <div className="min-w-0 flex-1 text-sm font-medium text-muted-foreground pb-1 truncate">
              {blog.subscribers_count.toLocaleString()} {t('blog.subscribers')}
            </div>
          )}
        </div>
        
        <div className="min-w-0 flex-1 pt-3">
          <h3 className="font-semibold text-foreground truncate">{blog.name}</h3>
          <p className="text-sm text-muted-foreground truncate">@{blog.slug}</p>
          {blog.description ? (
            <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">{blog.description}</p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
