/**
 * Hub types for feed taxonomy (groups → hubs) and user subscriptions
 */

export interface Hub {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  sort_order: number;
  group_id: string;
}

export interface HubGroup {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  hubs: HubWithSubscription[];
}

export interface HubWithSubscription extends Hub {
  subscribed: boolean;
}

export interface HubRef {
  id: string;
  name: string;
  slug: string;
}
