/**
 * User hover card: shows profile preview (avatar, name, @tag, bio, followers/following, Follow, Profile link) on hover.
 * Desktop only; on mobile renders plain link. Only one user popover open at a time (global store); when the same user
 * appears in multiple places (e.g. list of posts), only the hovered trigger instance shows the card (openTriggerId).
 */
import { useId } from 'react';
import { Link } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, User } from '@phosphor-icons/react';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getProfileHeader } from '@/api/profile';
import { checkFollowStatus, followUser, unfollowUser } from '@/api/follow';
import { queryKeys } from '@/lib/queryConstants';
import { useTranslation } from '@/hooks/useTranslation';
import { useRealmId, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import { useUserPopoverStore } from '@/stores/userPopoverStore';
import { useAuthStore } from '@/stores/authStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { toast } from 'sonner';
import { MOBILE_BREAKPOINT } from '@/lib/constants';
import type { AuthorRef } from '@/types/profile';

const PROFILE_HEADER_STALE_MS = 3 * 60 * 1000;

interface UserCardPopoverProps {
  user: AuthorRef;
  children?: React.ReactNode;
  className?: string;
}

function getUserProfileId(user: AuthorRef): string {
  const id = user.uuid ?? user.id;
  return id != null ? String(id) : '';
}

function UserCardContent({ userId, open }: { userId: string; open: boolean }) {
  const { t } = useTranslation();
  const realmId = useRealmId();
  const realmSlug = useRealmSlugOrDefault();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const currentUserId = currentUser?.uuid ?? (currentUser?.id != null ? String(currentUser.id) : undefined);
  const isOwnProfile = !!currentUserId && currentUserId === userId;

  const { data: header, isLoading, isError } = useQuery({
    queryKey: queryKeys.profileHeader(userId, realmSlug),
    queryFn: () => getProfileHeader(userId, realmId),
    enabled: open && !!userId,
    staleTime: PROFILE_HEADER_STALE_MS,
  });

  const { data: followStatus } = useQuery({
    queryKey: queryKeys.followStatus(userId),
    queryFn: () => (currentUserId && !isOwnProfile ? checkFollowStatus(userId, currentUserId) : null),
    enabled: open && !!userId && !!currentUserId && !isOwnProfile,
    staleTime: 60 * 1000,
  });
  const isFollowing = !!followStatus;

  const followMutation = useMutation({
    mutationFn: () => followUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profileHeader(userId, realmSlug) });
      queryClient.invalidateQueries({ queryKey: queryKeys.followStatus(userId) });
      toast.success(t('profile.followed'));
    },
  });
  const unfollowMutation = useMutation({
    mutationFn: () => unfollowUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profileHeader(userId, realmSlug) });
      queryClient.invalidateQueries({ queryKey: queryKeys.followStatus(userId) });
      toast.success(t('profile.unfollowed'));
    },
  });

  if (!open) return null;
  if (isError) {
    return (
      <p className="text-sm text-muted-foreground py-2">
        {t('common.loadError') || 'Не удалось загрузить'}
      </p>
    );
  }
  if (isLoading || !header) {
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

  const { user, stats } = header;
  const displayName = user.nickname?.trim() || user.username?.trim() || '';
  const handle = user.tag ? `@${user.tag}` : (user.username ? `@${user.username}` : '');
  const avatarUrl = normalizeR2Url(user.avatarUrl ?? user.avatar ?? '') ?? undefined;
  const initials = displayName.slice(0, 2).toUpperCase() || '?';
  const profilePath = getProfilePath(realmSlug, userId);
  const hasVoyagerBadge = Boolean((user as any).hasActiveSubscription);

  return (
    <div className="flex flex-col gap-3 text-foreground">
      <div className="flex items-start gap-3">
        <Avatar className="h-12 w-12 shrink-0 rounded-lg border border-border/60">
          <AvatarImage src={avatarUrl} alt={displayName} className="rounded-lg" />
          <AvatarFallback className="rounded-lg bg-muted text-sm text-muted-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="font-semibold text-foreground truncate">{displayName}</p>
            {hasVoyagerBadge && (
              <span
                className="inline-flex items-center rounded-full border border-primary/60 bg-primary/5 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary shrink-0"
                title={t('pricing.statusCard.title')}
              >
                {t('pricing.plans.voyager.name')}
              </span>
            )}
          </div>
          {handle && <p className="text-xs text-muted-foreground">{handle}</p>}
          {user.bio && (
            <p className="text-sm text-muted-foreground line-clamp-2">{user.bio}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {stats.followers} {t('profile.followersLabel')}
            {' · '}
            {stats.following} {t('profile.followingLabel')}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 pt-0 border-t border-border/60">
        {!isOwnProfile && currentUser && (
          <Button
            variant={isFollowing ? 'secondary' : 'default'}
            size="sm"
            className="w-full min-h-[44px] gap-2"
            onClick={(e) => {
              e.preventDefault();
              if (isFollowing) unfollowMutation.mutate();
              else followMutation.mutate();
            }}
            disabled={followMutation.isPending || unfollowMutation.isPending}
            aria-label={isFollowing ? t('profile.unsubscribe') : t('profile.subscribe')}
          >
            <UserPlus size={16} />
            {isFollowing ? t('profile.unsubscribe') : t('profile.subscribe')}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="w-full min-h-[44px] gap-2"
          asChild
        >
          <Link to={profilePath} onClick={(e) => e.stopPropagation()}>
            <User size={16} />
            {t('accountSheet.viewProfile')}
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function UserCardPopover({ user, children, className }: UserCardPopoverProps) {
  const realmSlug = useRealmSlugOrDefault();
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);
  const triggerId = useId();
  const openUserId = useUserPopoverStore((s) => s.openUserId);
  const openTriggerId = useUserPopoverStore((s) => s.openTriggerId);
  const setOpen = useUserPopoverStore((s) => s.setOpen);
  const setClose = useUserPopoverStore((s) => s.setClose);
  const userId = getUserProfileId(user);
  const open = openUserId === userId && openTriggerId === triggerId;

  const displayName = user.nickname?.trim() || user.username?.trim() || '';

  const trigger =
    children ?? (
      <Link
        to={userId ? getProfilePath(realmSlug, userId) : '#'}
        className="hover:text-foreground transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {displayName}
      </Link>
    );

  if (isMobile || !userId) {
    return <span className={className}>{trigger}</span>;
  }

  return (
    <HoverCard
      open={open}
      onOpenChange={(next) => (next ? setOpen(userId, triggerId) : setClose())}
      openDelay={300}
      closeDelay={150}
    >
      <HoverCardTrigger asChild className={className}>
        {trigger}
      </HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="start"
        className="w-80 rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle text-foreground p-4 shadow-md"
        sideOffset={8}
        avoidCollisions={false}
      >
        <UserCardContent userId={userId} open={open} />
      </HoverCardContent>
    </HoverCard>
  );
}
