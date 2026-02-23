/**
 * Popular tags sidebar block.
 * Accepts tags externally (computed from parent page data) or uses defaults.
 */
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

const DEFAULT_TAGS = ['React', 'TypeScript', 'Next.js', 'Tailwind', 'shadcn/ui', '#мне_лень_объяснять', '#ronin4ever', 'Supabase'];

interface SidebarPopularTagsProps {
  tags?: string[];
  selectedTags?: string[];
  onTagClick?: (tag: string) => void;
  /** Optional i18n key for header (e.g. trending.topTags). Default: home.tags.title */
  titleKey?: string;
}

export function SidebarPopularTags({
  tags,
  selectedTags = [],
  onTagClick,
  titleKey = 'home.tags.title',
}: SidebarPopularTagsProps) {
  const { t } = useTranslation();
  const displayTags = tags && tags.length > 0 ? tags : DEFAULT_TAGS;

  return (
    <SidebarCard>
      <SidebarCardHeader title={t(titleKey)} />
      <div className="flex flex-wrap gap-2">
        {displayTags.map((tag) => {
          const isActive = selectedTags.includes(tag);
          return (
            <Badge
              key={tag}
              variant="secondary"
              className={cn(
                'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                  : 'bg-primary/10 text-primary hover:bg-primary/15'
              )}
              onClick={() => onTagClick?.(tag)}
              aria-pressed={isActive}
            >
              {tag}
            </Badge>
          );
        })}
      </div>
    </SidebarCard>
  );
}
