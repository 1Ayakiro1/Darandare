/**
 * Hub subscription: subscribed hub IDs query + toggle mutation with shared invalidation.
 * Use on HomePage, HubPage, PostsPage, FeedSettingsPage for consistent cache behaviour.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSubscribedHubIds, toggleHubSubscription, hubsQueryOptions, HUB_SUBSCRIPTION_INVALIDATE_KEYS } from '@/api/hubs';
import { queryKeys } from '@/lib/queryConstants';
import { useToast } from '@/components/ui/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';

export function useHubSubscription() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useTranslation();

  const { data: subscribedHubIds = [], isLoading: isLoadingSubscribed } = useQuery({
    queryKey: queryKeys.subscribedHubIds(),
    queryFn: getSubscribedHubIds,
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
        toast({ title: t('feedSettings.subscribedSuccess', { name: hub.name }) });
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
