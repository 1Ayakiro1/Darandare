/**
 * Sheet that shows discovery content (trending, tags, authors, etc.) on demand.
 * Replaces the former right sidebar content.
 */
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTranslation } from '@/hooks/useTranslation';

interface DiscoverSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: React.ReactNode;
}

export function DiscoverSheet({ open, onOpenChange, children }: DiscoverSheetProps) {
  const { t } = useTranslation();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col sm:max-w-md"
        aria-describedby={undefined}
      >
        <SheetHeader>
          <SheetTitle>{t('community.discover')}</SheetTitle>
        </SheetHeader>
        <ScrollArea className="flex-1 min-h-0 -mx-6 px-6">
          <div className="space-y-3 pb-6">{children}</div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
