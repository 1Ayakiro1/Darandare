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
  image_url?: string | null;
  subscribers_count?: number;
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

/** Hub with full details for hub page and popover (from get_hub_details RPC) */
export interface HubWithDetails {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  banner_url?: string | null;
  subscribers_count: number;
}
