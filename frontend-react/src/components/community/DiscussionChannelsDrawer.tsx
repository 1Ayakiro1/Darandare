/**
 * Mobile/tablet drawer for discussion channels.
 * Opens from the left as a sheet, showing the same channels list
 * as the desktop left panel.
 */
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useTranslation } from '@/hooks/useTranslation';
import { DiscussionChannels } from './DiscussionChannels';

interface DiscussionChannelsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCategorySlug?: string | null;
  onCategorySelect: (slug: string | null) => void;
}

export function DiscussionChannelsDrawer({
  open,
  onOpenChange,
  activeCategorySlug,
  onCategorySelect,
}: DiscussionChannelsDrawerProps) {
  const { t } = useTranslation();

  const handleSelect = (slug: string | null) => {
    onCategorySelect(slug);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[280px] sm:w-[320px] flex flex-col p-0">
        <SheetHeader className="px-4 pt-4 pb-3 border-b border-border/50">
          <SheetTitle className="text-sm font-semibold">
            {t('discussions.channels.title')}
          </SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-2 py-3">
          <DiscussionChannels
            activeCategorySlug={activeCategorySlug}
            onCategorySelect={handleSelect}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
