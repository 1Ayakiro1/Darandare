/**
 * Blog members section: shows owners and editors separated by roles.
 * Used in BlogInfoContent to display blog administration.
 */
import { useQuery } from '@tanstack/react-query';
import { Users, Shield } from '@phosphor-icons/react';
import { useTranslation } from '@/hooks/useTranslation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { getBlogMembers } from '@/api/blogs';
import type { Blog } from '@/types/blog';
import { logger } from '@/lib/logger';

interface BlogMembersSectionProps {
  blog: Blog;
  blogId: string;
}

export function BlogMembersSection({ blog, blogId }: BlogMembersSectionProps) {
  const { t } = useTranslation();

  const editorsQuery = useQuery({
    queryKey: ['blog-members', blogId],
    queryFn: () => getBlogMembers(blogId),
    enabled: !!blogId,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const editors = editorsQuery.data ?? [];
  const admins = editors.filter((e) => e.role === 'admin');
  const blogEditors = editors.filter((e) => e.role === 'editor');

  // Debug logging
  console.log('%c[Component] BlogMembersSection RENDER', 'color: #9333ea; font-weight: bold', {
    blogId,
    isLoading: editorsQuery.isLoading,
    isError: editorsQuery.isError,
    error: editorsQuery.error,
    editorsCountTotal: editors.length,
    adminsCount: admins.length,
    editorsCount: blogEditors.length,
    hideAdministration: (blog as any).hide_administration,
    owner: blog.owner,
  });
  
  logger.debug('[BlogMembersSection]', {
    blogId,
    isLoading: editorsQuery.isLoading,
    isError: editorsQuery.isError,
    error: editorsQuery.error,
    editorsCountTotal: editors.length,
    adminsCount: admins.length,
    editorsCount: blogEditors.length,
    owner: blog.owner,
  });

  // Show owner and admins
  // If administration is hidden by blog owner, don't show members section
  if ((blog as any).hide_administration) {
    console.log('%c[Component] BlogMembersSection HIDDEN (hide_administration=true)', 'color: #f59e0b; font-weight: bold', { blogId });
    logger.debug('[BlogMembersSection] Administration hidden by blog owner');
    return (
      <div className="px-4 py-3 border-b border-border">
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
          {t('blog.members')}
        </h3>
        <p className="text-sm text-muted-foreground">{t('blog.administrationHidden')}</p>
      </div>
    );
  }

  const hasMembers = !!blog.owner || admins.length > 0 || blogEditors.length > 0;

  if (!hasMembers && !editorsQuery.isLoading) {
    console.log('%c[Component] BlogMembersSection NO MEMBERS', 'color: #f59e0b', { blogId, hasOwner: !!blog.owner, adminsCount: admins.length, editorsCount: blogEditors.length });
    logger.debug('[BlogMembersSection] No members to show');
    return null;
  }

  console.log('%c[Component] BlogMembersSection RENDERING MEMBERS SECTION', 'color: #16a34a; font-weight: bold', { 
    blogId, 
    hasOwner: !!blog.owner, 
    adminsCount: admins.length, 
    editorsCount: blogEditors.length,
    isLoading: editorsQuery.isLoading 
  });

  return (
    <div className="px-4 py-3 border-b border-border">
      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
        {t('blog.members')}
      </h3>

      {/* Owner */}
      {blog.owner && (
        <div className="space-y-2 mb-3">
          <div className="flex items-center gap-1 mb-1.5">
            <Shield size={14} className="text-primary" />
            <p className="text-xs font-medium text-muted-foreground uppercase">{t('blog.owner')}</p>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)]">
              <AvatarImage src={blog.owner.avatar_url ?? undefined} alt={blog.owner.username} />
              <AvatarFallback className="rounded-[var(--radius-sm)] text-xs">
                {(blog.owner.nickname || blog.owner.username || '?')[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground truncate">
                {blog.owner.nickname || blog.owner.username}
              </p>
              {blog.owner.username && (
                <p className="text-xs text-muted-foreground truncate">@{blog.owner.username}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admins */}
      {editorsQuery.isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)]" />
              <div className="space-y-1 flex-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-2 w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {admins.length > 0 && (
            <div className="space-y-2 mb-3">
              <div className="flex items-center gap-1 mb-1.5">
                <Users size={14} className="text-muted-foreground" />
                <p className="text-xs font-medium text-muted-foreground uppercase">{t('blog.admins')}</p>
              </div>
              <ul className="space-y-2">
                {admins.map((editor) => (
                  <li key={editor.user_id} className="flex items-center gap-2 min-w-0">
                    <Avatar className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)]">
                      <AvatarImage src={editor.user?.avatar_url ?? undefined} alt="" />
                      <AvatarFallback className="rounded-[var(--radius-sm)] text-xs">
                        {(editor.user?.nickname || editor.user?.username || '?')[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {editor.user?.nickname || editor.user?.username || editor.user_id}
                      </p>
                      {editor.user?.username && (
                        <p className="text-xs text-muted-foreground truncate">@{editor.user.username}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {blogEditors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1 mb-1.5">
                <Users size={14} className="text-muted-foreground" />
                <p className="text-xs font-medium text-muted-foreground uppercase">{t('blog.editors')}</p>
              </div>
              <ul className="space-y-2">
                {blogEditors.map((editor) => (
                  <li key={editor.user_id} className="flex items-center gap-2 min-w-0">
                    <Avatar className="h-8 w-8 shrink-0 rounded-[var(--radius-sm)]">
                      <AvatarImage src={editor.user?.avatar_url ?? undefined} alt="" />
                      <AvatarFallback className="rounded-[var(--radius-sm)] text-xs">
                        {(editor.user?.nickname || editor.user?.username || '?')[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {editor.user?.nickname || editor.user?.username || editor.user_id}
                      </p>
                      {editor.user?.username && (
                        <p className="text-xs text-muted-foreground truncate">@{editor.user.username}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
