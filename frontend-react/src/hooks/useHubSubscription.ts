/**
 * Hub subscription: subscribed hub IDs query + toggle mutation with shared invalidation.
 * Use on HomePage, HubPage, PostsPage, FeedSettingsPage for consistent cache behaviour.
 * When realmSlug is passed, only hub IDs in that realm are returned (for realm-scoped feeds).
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSubscribedHubIds, toggleHubSubscription, hubsQueryOptions, HUB_SUBSCRIPTION_INVALIDATE_KEYS } from '@/api/hubs';
import { queryKeys } from '@/lib/queryConstants';
import { getHubDisplayName } from '@/lib/hub-i18n';
import { toast } from 'sonner';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';

export function useHubSubscription(realmId?: string | null) {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const { data: subscribedHubIds = [], isLoading: isLoadingSubscribed } = useQuery({
    queryKey: queryKeys.subscribedHubIds(realmId ?? undefined),
    queryFn: () => getSubscribedHubIds(realmId ?? undefined),
    ...hubsQueryOptions,
    enabled: !!user?.id,
  });

  const toggleMutation = useMutation({
    mutationFn: toggleHubSubscription,
    onSuccess: () => {
      HUB_SUBSCRIPTION_INVALIDATE_KEYS.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey });
      });
    },
  });

  const handleSubscribeToHub = (hub: { id: string; name: string; slug: string }) => {
    toggleMutation.mutate(hub.id, {
      onSuccess: () => {
        toast.success(t('feedSettings.subscribedSuccess', { name: getHubDisplayName(hub, t) }));
      },
    });
  };

  return {
    subscribedHubIds,
    isLoadingSubscribed,
    toggleMutation,
    handleSubscribeToHub,
  };
}
