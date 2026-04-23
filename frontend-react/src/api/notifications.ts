/**
 * Notifications API using Supabase REST API
 * Supabase API
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type { Notification, NotificationType } from '@/types/notification';

/**
 * Get current user UUID from Supabase auth.
 * Uses the direct session approach for reliability.
 */
async function getCurrentUserUuid() {
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error) {
    logger.error('Error getting session:', error);
    return null;
  }
  
  if (!session?.user?.id) {
    logger.warn('No authenticated user found');
    return null;
  }
  
  return session.user.id;
}

// mapRealmSlug больше не используется, так как RPC функции возвращают realm_name напрямую

function transformNotification(raw: any): Notification {
  // RPC функции возвращают плоские поля с префиксами
  const actor = {
    id: raw.actor_id,
    username: raw.actor_username || '',
    avatar: raw.actor_avatar_url || undefined,
  };

  const realmSlug = raw.realm_name 
    ? (raw.realm_name.toLowerCase() === 'it' ? 'it' : 
       raw.realm_name.toLowerCase() === 'science' ? 'science' : 'life')
    : null;

  return {
    id: String(raw.id),
    type: raw.type as NotificationType,
    realmId: raw.realm_id ? String(raw.realm_id) : null,
    realmSlug,
    actor: {
      id: String(actor.id),
      username: actor.username || '',
      avatar: actor.avatar || undefined,
    },
    article: raw.article_id
      ? {
          id: String(raw.article_id),
          title: raw.article_title || '',
        }
      : undefined,
    comment: raw.comment_id
      ? {
          id: String(raw.comment_id),
          text: raw.comment_content || '',
        }
      : undefined,
    post: raw.post_id
      ? {
          id: String(raw.post_id),
          title: raw.post_title || undefined,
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
 * Fetch notifications for the current user using optimized RPC function.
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

    // Используем новую оптимизированную RPC функцию
    const { data, error } = await supabase.rpc('get_user_notifications', {
      p_user_id: userUuid,
      p_limit: take,
      p_offset: skip,
      p_unread_only: options?.isRead === false,
      p_types: options?.type ? [options.type] : null
    });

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

    // Используем новую оптимизированную RPC функцию
    const { data, error } = await supabase.rpc('get_unread_notifications_count', {
      p_user_id: userUuid
    });

    if (error) {
      logger.error('Error fetching unread count', error);
      return 0;
    }

    // Суммируем все непрочитанные уведомления
    return (data || []).reduce((total: number, item: any) => total + Number(item.count), 0);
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

    // Используем новую оптимизированную RPC функцию
    const { error } = await supabase.rpc('mark_notifications_read', {
      p_user_id: userUuid,
      p_notification_ids: [notificationId]
    });

    if (error) {
      logger.error('Error marking notification as read', error);
      throw error;
    }

    const readAt = new Date().toISOString();

    return {
      id: notificationId,
      isRead: true,
      readAt,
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

    // Используем новую оптимизированную RPC функцию
    const { data, error } = await supabase.rpc('get_user_notifications', {
      p_user_id: userUuid,
      p_limit: limit,
      p_offset: 0,
      p_unread_only: false,
      p_types: null
    });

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

    // Используем новую оптимизированную RPC функцию
    const { error } = await supabase.rpc('mark_notifications_read', {
      p_user_id: userUuid,
      p_notification_ids: null // Отмечаем все уведомления
    });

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

// ─── Новые функции на основе улучшенных RPC ───────────────────────────

export interface NotificationFilters {
  types?: NotificationType[];
  dateFrom?: string;
  dateTo?: string;
  unreadOnly?: boolean;
}

/**
 * Получить уведомления с расширенной фильтрацией
 */
export async function getNotificationsFiltered(
  skip: number = 0,
  take: number = 50,
  filters: NotificationFilters = {}
): Promise<Notification[]> {
  try {
    const userUuid = await getCurrentUserUuid();

    if (!userUuid) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase.rpc('get_notifications_filtered', {
      p_user_id: userUuid,
      p_limit: take,
      p_offset: skip,
      p_filters: {
        types: filters.types || null,
        date_from: filters.dateFrom || null,
        date_to: filters.dateTo || null,
        unread_only: filters.unreadOnly || false
      }
    });

    if (error) {
      logger.error('Error fetching filtered notifications', error);
      throw error;
    }

    return (data || []).map(transformNotification);
  } catch (error: any) {
    logger.error('Error in getNotificationsFiltered', error);
    throw error;
  }
}

/**
 * Массовые операции с уведомлениями
 */
export async function bulkNotificationOperations(
  operation: 'mark_read' | 'mark_unread' | 'delete',
  notificationIds: string[]
): Promise<number> {
  try {
    const userUuid = await getCurrentUserUuid();

    if (!userUuid) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase.rpc('bulk_notification_operations', {
      p_operation: operation,
      p_notification_ids: notificationIds,
      p_user_id: userUuid
    });

    if (error) {
      logger.error('Error in bulk notification operations', error);
      throw error;
    }

    return data || 0;
  } catch (error: any) {
    logger.error('Error in bulkNotificationOperations', error);
    throw error;
  }
}

/**
 * Получить количество непрочитанных уведомлений по типам
 */
export async function getUnreadCountByType(): Promise<{ type: NotificationType; count: number }[]> {
  try {
    const userUuid = await getCurrentUserUuid();

    if (!userUuid) {
      return [];
    }

    const { data, error } = await supabase.rpc('get_unread_notifications_count', {
      p_user_id: userUuid
    });

    if (error) {
      logger.error('Error fetching unread count by type', error);
      return [];
    }

    return (data || []).map((item: any) => ({
      type: item.type as NotificationType,
      count: Number(item.count)
    }));
  } catch (error: any) {
    logger.error('Error in getUnreadCountByType', error);
    return [];
  }
}

