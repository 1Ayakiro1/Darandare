/**
 * Mobile/tablet drawer for discussion channels.
 * Uses bottom Drawer (vaul) on mobile, left Sheet on tablet/desktop.
 */
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Drawer } from '@/components/ui/drawer';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { MOBILE_BREAKPOINT } from '@/lib/constants';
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
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);

  const handleSelect = (slug: string | null) => {
    onCategorySelect(slug);
    onOpenChange(false);
  };

  const channelsContent = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-border/50 shrink-0">
        <h2 className="text-sm font-semibold">
          {t('discussions.channels.title')}
        </h2>
      </div>
      {/* Scrollable channels list */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        <DiscussionChannels
          activeCategorySlug={activeCategorySlug}
          onCategorySelect={handleSelect}
        />
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
        <Drawer.Content
          className="h-[80vh] flex flex-col p-0 gap-0"
          hideCloseButton
          showHandle
        >
          {channelsContent}
        </Drawer.Content>
      </Drawer>
    );
  }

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
