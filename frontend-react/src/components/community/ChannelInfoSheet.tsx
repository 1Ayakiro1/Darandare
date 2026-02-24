/**
 * Sheet with channel info: name, description, subscriber count. Owner can open Manage from here.
 */
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import type { Channel } from '@/types/channel';

interface ChannelInfoSheetProps {
  channel: Channel | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isOwner: boolean;
  onOpenManage?: () => void;
}

export function ChannelInfoSheet({
  channel,
  open,
  onOpenChange,
  isOwner,
  onOpenManage,
}: ChannelInfoSheetProps) {
  const { t } = useTranslation();
  if (!channel) return null;

  const initial = channel.name?.[0]?.toUpperCase() ?? '?';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="sr-only">{channel.name}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-4 pt-2">
          <div className="flex items-center gap-3">
            <Avatar className="h-14 w-14 rounded-[var(--radius-md)] shrink-0">
              <AvatarImage src={normalizeR2Url(channel.avatar_url ?? '') ?? undefined} alt={channel.name} />
              <AvatarFallback className="rounded-[var(--radius-md)] text-lg">{initial}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-foreground truncate">{channel.name}</h2>
              {channel.subscribers_count != null && (
                <p className="text-sm text-muted-foreground">
                  {channel.subscribers_count} {t('channel.subscribers')}
                </p>
              )}
            </div>
          </div>
          {channel.description && (
            <div>
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                {t('channel.description')}
              </h3>
              <p className="text-sm text-foreground whitespace-pre-wrap">{channel.description}</p>
            </div>
          )}
          {isOwner && onOpenManage && (
            <Button variant="outline" className="w-full min-w-[44px]" onClick={() => { onOpenChange(false); onOpenManage(); }}>
              {t('channel.manage')}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
