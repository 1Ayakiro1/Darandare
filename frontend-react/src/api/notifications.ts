/**
 * Notifications API using Supabase REST API
 * Supabase API
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type { Notification, NotificationType } from '@/types/notification';
import type { RealmSlug } from '@/lib/realms';

/**
 * Get current user from the local session cache.
 * Unlike getUser(), getSession() does NOT make a network request —
 * it reads from the in-memory/localStorage cache, making it safe
 * for high-frequency polling (every 10s).
 */
async function getSessionUser() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user ?? null;
}

/**
 * Get current user UUID from auth store or session.
 * This ensures we use the correct UUID for database queries.
 */
async function getCurrentUserUuid() {
  // Try to get from auth store first (more reliable)
  const { useAuthStore } = await import('@/stores/authStore');
  const authUser = useAuthStore.getState().user;
  
  if (authUser?.uuid) {
    return authUser.uuid;
  }
  
  // Fallback to session
  const sessionUser = await getSessionUser();
  return sessionUser?.id || null;
}

function mapRealmSlug(raw: any): RealmSlug | null {
  const realm = raw.realm as { slug?: string } | null | undefined;
  const slug = realm?.slug;
  if (slug === 'it' || slug === 'science' || slug === 'life') {
    return slug;
  }
  return null;
}

function transformNotification(raw: any): Notification {
  const actor = typeof raw.actor === 'object' && raw.actor !== null
    ? raw.actor
    : { id: raw.actor_id, username: '', avatar_url: null };

  const realmSlug = mapRealmSlug(raw);

  return {
    id: String(raw.id),
    type: raw.type as NotificationType,
    realmId: raw.realm_id ? String(raw.realm_id) : null,
    realmSlug,
    actor: {
      id: String(actor.id || raw.actor_id),
      username: actor.username || '',
      avatar: actor.avatar_url || undefined,
    },
    article: raw.article
      ? {
          id: String(raw.article.id || raw.article_id),
          title: raw.article.title || '',
        }
      : undefined,
    comment: raw.comment
      ? {
          id: String(raw.comment.id || raw.comment_id),
          text: raw.comment.text || '',
        }
      : undefined,
    post:
      raw.post || raw.post_id
        ? {
            id: String((raw.post && raw.post.id) || raw.post_id),
            title: raw.post?.title,
            content: raw.post?.content,
          }
        : undefined,
    isRead: raw.is_read || false,
    readAt: raw.read_at || undefined,
    metadata: raw.metadata || undefined,
    createdAt: raw.created_at || new Date().toISOString(),
  };
}

export interface GetNotificationsOptions {
  isRead?: boolean;
  type?: NotificationType;
}

/**
 * Fetch notifications for the current user with offset pagination.
 * Optional filters: isRead (e.g. false for unread only), type (single NotificationType).
 */
export async function getNotifications(
  skip: number = 0,
  take: number = 50,
  options?: GetNotificationsOptions
): Promise<Notification[]> {
  try {
    const userUuid = await getCurrentUserUuid();

    if (!userUuid) {
      throw new Error('Not authenticated');
    }

    let query = supabase
      .from('notifications')
      .select(`
        *,
        actor:profiles!notifications_actor_id_fkey (
          id,
          username,
          avatar_url
        ),
        article:articles!notifications_article_id_fkey (
          id,
          title
        ),
        comment:comments!notifications_comment_id_fkey (
          id,
          text
        ),
        post:posts!notifications_post_id_fkey (
          id,
          title,
          content
        ),
        realm:realms!notifications_realm_id_fkey (
          slug
        )
      `)
      .eq('user_id', userUuid);

    if (options?.isRead === false) {
      query = query.eq('is_read', false);
    }
    if (options?.type != null) {
      query = query.eq('type', options.type);
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .range(skip, skip + take - 1);

    if (error) {
      logger.error('Error fetching notifications', error);
      throw error;
    }

    return (data || []).map(transformNotification);
  } catch (error: any) {
    logger.error('Error in getNotifications', error);
    throw error;
  }
}

/**
 * Получить количество непрочитанных уведомлений
 */
export async function getUnreadCount(): Promise<number> {
  try {
    const userUuid = await getCurrentUserUuid();
    
    if (!userUuid) {
      return 0;
    }

    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userUuid)
      .eq('is_read', false);

    if (error) {
      logger.error('Error fetching unread count', error);
      return 0;
    }

    return count || 0;
  } catch (error: any) {
    logger.error('Error in getUnreadCount', error);
    return 0;
  }
}

/**
 * Пометить уведомление как прочитанное
 */
export async function markAsRead(notificationId: string): Promise<{ id: string; isRead: boolean; readAt: string }> {
  try {
    const userUuid = await getCurrentUserUuid();
    
    if (!userUuid) {
      throw new Error('Not authenticated');
    }

    const readAt = new Date().toISOString();

    const { data, error } = await supabase
      .from('notifications')
      .update({
        is_read: true,
        read_at: readAt,
      })
      .eq('id', notificationId)
      .eq('user_id', userUuid)
      .select()
      .single();

    if (error) {
      logger.error('Error marking notification as read', error);
      throw error;
    }

    return {
      id: data.id,
      isRead: data.is_read,
      readAt: data.read_at || readAt,
    };
  } catch (error: any) {
    logger.error('Error in markAsRead', error);
    throw error;
  }
}

/**
 * Получить последние уведомления (для popover когда нет непрочитанных)
 */
export async function getRecentNotifications(limit: number = 8): Promise<Notification[]> {
  try {
    const userUuid = await getCurrentUserUuid();
    
    if (!userUuid) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('notifications')
      .select(`
        *,
        actor:profiles!notifications_actor_id_fkey (
          id,
          username,
          avatar_url
        ),
        article:articles!notifications_article_id_fkey (
          id,
          title
        ),
        comment:comments!notifications_comment_id_fkey (
          id,
          text
        ),
        post:posts!notifications_post_id_fkey (
          id,
          title,
          content
        ),
        realm:realms!notifications_realm_id_fkey (
          slug
        )
      `)
      .eq('user_id', userUuid)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      logger.error('Error fetching recent notifications', error);
      throw error;
    }

    return (data || []).map(transformNotification);
  } catch (error: any) {
    logger.error('Error in getRecentNotifications', error);
    throw error;
  }
}

/**
 * Пометить все уведомления как прочитанные
 */
export async function markAllAsRead(): Promise<void> {
  try {
    const userUuid = await getCurrentUserUuid();
    
    if (!userUuid) {
      throw new Error('Not authenticated');
    }

    const readAt = new Date().toISOString();

    const { error } = await supabase
      .from('notifications')
      .update({
        is_read: true,
        read_at: readAt,
      })
      .eq('user_id', userUuid)
      .eq('is_read', false);

    if (error) {
      logger.error('Error marking all notifications as read', error);
      throw error;
    }
  } catch (error: any) {
    logger.error('Error in markAllAsRead', error);
    throw error;
  }
}

/**
 * Удалить уведомление
 */
export async function deleteNotification(notificationId: string): Promise<boolean> {
  try {
    const userUuid = await getCurrentUserUuid();
    
    if (!userUuid) {
      throw new Error('Not authenticated');
    }

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('user_id', userUuid);

    if (error) {
      logger.error('Error deleting notification', error);
      throw error;
    }

    return true;
  } catch (error: any) {
    logger.error('Error in deleteNotification', error);
    throw error;
  }
}

// ─── Notification preferences (settings toggles) ───────────────────────────

export interface NotificationPreferences {
  push_comments: boolean;
  push_reactions: boolean;
  push_add_to_collection: boolean;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  push_comments: true,
  push_reactions: true,
  push_add_to_collection: true,
};

/**
 * Load current user's notification preferences. If no row exists, returns defaults without writing to DB.
 */
export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const userUuid = await getCurrentUserUuid();
  if (!userUuid) {
    throw new Error('Not authenticated');
  }
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('push_comments, push_reactions, push_add_to_collection')
    .eq('user_id', userUuid)
    .maybeSingle();
  if (error) {
    logger.error('Error fetching notification preferences', error);
    throw error;
  }
  if (!data) {
    return { ...DEFAULT_PREFERENCES };
  }
  return {
    push_comments: data.push_comments ?? true,
    push_reactions: data.push_reactions ?? true,
    push_add_to_collection: data.push_add_to_collection ?? true,
  };
}

/**
 * Save notification preferences (upsert by user_id). RLS allows only own row.
 */
export async function updateNotificationPreferences(prefs: Partial<NotificationPreferences>): Promise<void> {
  const userUuid = await getCurrentUserUuid();
  if (!userUuid) {
    throw new Error('Not authenticated');
  }
  const payload = {
    user_id: userUuid,
    push_comments: prefs.push_comments ?? DEFAULT_PREFERENCES.push_comments,
    push_reactions: prefs.push_reactions ?? DEFAULT_PREFERENCES.push_reactions,
    push_add_to_collection: prefs.push_add_to_collection ?? DEFAULT_PREFERENCES.push_add_to_collection,
  };
  const { error } = await supabase.from('notification_preferences').upsert(payload, {
    onConflict: 'user_id',
  });
  if (error) {
    logger.error('Error updating notification preferences', error);
    throw error;
  }
}

