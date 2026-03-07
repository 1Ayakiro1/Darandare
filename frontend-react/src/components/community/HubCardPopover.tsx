/**
 * Hub hover card: shows hub avatar, name, @slug, description, subscribers, Subscribe on hover (or tap) over hub link.
 * Only one hub popover is open at a time (global state) to avoid overlapping.
 */
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Bell, Folder } from '@phosphor-icons/react';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getHubById } from '@/api/hubs';
import { useHubSubscription } from '@/hooks/useHubSubscription';
import { queryKeys } from '@/lib/queryConstants';
import { useTranslation } from '@/hooks/useTranslation';
import { useRealmId } from '@/hooks/useRealm';
import { getHubDisplayName } from '@/lib/hub-i18n';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import { useHubPopoverStore } from '@/stores/hubPopoverStore';
import type { HubRef } from '@/types/hub';

interface HubCardPopoverProps {
  hub: HubRef;
  /** Trigger content (e.g. hub name); defaults to hub.name inside a Link */
  children?: React.ReactNode;
  /** Optional class for the trigger wrapper */
  className?: string;
}

function HubCardContent({ hubId, open }: { hubId: string; open: boolean }) {
  const { t } = useTranslation();
  const realmId = useRealmId();
  const { data: hubDetails, isLoading, isError } = useQuery({
    queryKey: [...queryKeys.hubById(hubId), realmId ?? ''],
    queryFn: () => getHubById(hubId, realmId),
    enabled: open,
    staleTime: 2 * 60 * 1000,
  });
  const { subscribedHubIds, handleSubscribeToHub } = useHubSubscription();
  const isSubscribed = subscribedHubIds.includes(hubId);

  if (!open) return null;
  if (isError) {
    return (
      <p className="text-sm text-muted-foreground py-2">
        {t('common.loadError') || 'Не удалось загрузить'}
      </p>
    );
  }
  if (isLoading || !hubDetails) {
    return (
      <div className="flex items-center gap-3 p-1">
        <div className="h-12 w-12 shrink-0 rounded-full bg-muted animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-24 rounded bg-muted animate-pulse" />
          <div className="h-3 w-20 rounded bg-muted animate-pulse" />
          <div className="h-9 w-full rounded bg-muted animate-pulse mt-3" />
        </div>
      </div>
    );
  }

  const avatarUrl = normalizeR2Url(hubDetails.image_url ?? '') ?? undefined;
  const displayName = getHubDisplayName(hubDetails, t);
  const initials = displayName.slice(0, 2).toUpperCase() || '?';
  const description = hubDetails.description
    ? hubDetails.description.length > 120
      ? hubDetails.description.slice(0, 120) + '…'
      : hubDetails.description
    : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Avatar className="h-12 w-12 shrink-0 rounded-lg">
          <AvatarImage src={avatarUrl} alt={displayName} className="rounded-lg" />
          <AvatarFallback className="rounded-lg bg-muted text-sm">
            {avatarUrl ? initials : <Folder size={20} className="text-muted-foreground" />}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground truncate">{displayName}</p>
          <p className="text-xs text-muted-foreground">@{hubDetails.slug}</p>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{description}</p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {t('feedSettings.subscribersCount', { count: hubDetails.subscribers_count })}
          </p>
        </div>
      </div>
      <Button
        variant={isSubscribed ? 'secondary' : 'default'}
        size="sm"
        className="w-full min-h-[44px] gap-2"
        onClick={(e) => {
          e.preventDefault();
          handleSubscribeToHub({ id: hubDetails.id, name: displayName, slug: hubDetails.slug });
        }}
        aria-label={
          isSubscribed
            ? t('feedSettings.unsubscribe')
            : t('feedSettings.subscribeTo', { name: displayName })
        }
      >
        <Bell size={16} />
        {isSubscribed ? t('feedSettings.unsubscribe') : t('feedSettings.subscribe')}
      </Button>
    </div>
  );
}

export function HubCardPopover({ hub, children, className }: HubCardPopoverProps) {
  const { t } = useTranslation();
  const openHubId = useHubPopoverStore((s) => s.openHubId);
  const setOpenHubId = useHubPopoverStore((s) => s.setOpenHubId);
  const open = openHubId === hub.id;

  const trigger =
    children ?? (
      <Link
        to={`/community/hubs/${hub.slug}`}
        className="hover:text-foreground transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {getHubDisplayName(hub, t)}
      </Link>
    );

  return (
    <HoverCard
      open={open}
      onOpenChange={(next) => setOpenHubId(next ? hub.id : null)}
      openDelay={300}
      closeDelay={150}
    >
      <HoverCardTrigger asChild className={className}>
        {trigger}
      </HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="start"
        className="w-80"
        sideOffset={8}
        avoidCollisions={false}
      >
        <HubCardContent hubId={hub.id} open={open} />
      </HoverCardContent>
    </HoverCard>
  );
}
