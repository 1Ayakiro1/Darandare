/**
 * Discussion Categories API
 * Fetches discussion channels/categories for the left panel
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import type { DiscussionCategory, DiscussionCategoryGroup } from '@/types/discussion';

export async function getDiscussionCategories(): Promise<DiscussionCategoryGroup[]> {
  try {
    const { data, error } = await supabase
      .from('discussion_categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      logger.error('Failed to fetch discussion categories', error);
      return [];
    }

    // Group by group_name
    const groups = new Map<string, DiscussionCategory[]>();
    for (const cat of data ?? []) {
      const group = groups.get(cat.group_name) ?? [];
      group.push({
        id: cat.id,
        group_name: cat.group_name,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        icon: cat.icon ?? '#',
        sort_order: cat.sort_order,
        created_at: cat.created_at,
      });
      groups.set(cat.group_name, group);
    }

    return Array.from(groups.entries()).map(([group_name, categories]) => ({
      group_name,
      categories,
    }));
  } catch (err) {
    logger.error('Unexpected error fetching discussion categories', err);
    return [];
  }
}
