import { Link } from 'react-router';
import { useCommunityBasePath, useRealmSlugOrDefault } from '@/hooks/useRealm';
import { getProfilePath } from '@/lib/realms';
import {
  Users,
  Share,
  DotsThree,
  PencilSimple,
  Flag,
  Copy,
  ArrowSquareOut,
} from '@phosphor-icons/react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserCardPopover } from '@/components/community/UserCardPopover';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';
import { toast } from 'sonner';
import type { UserBlog } from '@/api/user-profile';

interface BlogCardProps {
  blog: UserBlog;
  className?: string;
}

export function BlogCard({ blog, className }: BlogCardProps) {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  const realmSlug = useRealmSlugOrDefault()
  const { user: currentUser } = useAuthStore()
  const isOwnBlog = currentUser?.uuid === blog.owner_id

  const handleShare = async () => {
    try {
      const url = `${window.location.origin}${communityBase}/blogs/${blog.id}`
      await navigator.clipboard.writeText(url)
      toast.success(t('common.copiedToClipboard'))
    } catch (error) {
      toast.error(t('common.failedToCopy'))
    }
  }

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}${communityBase}/blogs/${blog.id}`
      await navigator.clipboard.writeText(url)
      toast.success(t('common.copiedToClipboard'))
    } catch (error) {
      toast.error(t('common.failedToCopy'))
    }
  }

  return (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Заголовок и описание */}
            <div className="mb-3">
              <h3 className="font-semibold text-foreground mb-1 line-clamp-2">
                <Link 
                  to={`${communityBase}/blogs/${blog.id}`}
                  className="hover:text-primary transition-colors"
                >
                  {blog.name}
                </Link>
              </h3>
              {blog.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {blog.description}
                </p>
              )}
            </div>

            {/* Метаданные */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                <span>{blog.subscribers_count}</span>
                <span>{t('blog.subscribers')}</span>
              </div>
              {blog.is_private && (
                <Badge variant="secondary" className="text-xs">
                  {t('blog.private')}
                </Badge>
              )}
              <div className="flex items-center gap-1">
                <span>{t('blog.created')}</span>
                <span>{new Date(blog.created_at).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Автор */}
            <div className="flex items-center gap-2">
              <UserCardPopover user={{ id: blog.owner_id, username: blog.owner_username || '', avatar_url: blog.owner_avatar_url || undefined }}>
                <Avatar className="h-6 w-6">
                  <AvatarImage src={blog.owner_avatar_url || undefined} />
                  <AvatarFallback className="text-xs">
                    {blog.owner_username?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </UserCardPopover>
              <UserCardPopover user={{ id: blog.owner_id, username: blog.owner_username || '', avatar_url: blog.owner_avatar_url || undefined }}>
                <Link 
                  to={getProfilePath(realmSlug, blog.owner_username || blog.owner_id)}
                  className="text-sm hover:text-primary transition-colors"
                >
                  {blog.owner_username || t('common.unknown')}
                </Link>
              </UserCardPopover>
              {blog.owner_tag && (
                <Badge variant="outline" className="text-xs">
                  @{blog.owner_tag}
                </Badge>
              )}
            </div>
          </div>

          {/* Действия */}
          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <DotsThree className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleShare}>
                  <Share className="mr-2 h-4 w-4" />
                  {t('common.share')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleCopyLink}>
                  <Copy className="mr-2 h-4 w-4" />
                  {t('common.copyLink')}
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a
                    href={`${communityBase}/blogs/${blog.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ArrowSquareOut className="mr-2 h-4 w-4" />
                    {t('common.openInNewTab')}
                  </a>
                </DropdownMenuItem>
                {isOwnBlog && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to={`${communityBase}/blogs/${blog.id}/edit`}>
                        <PencilSimple className="mr-2 h-4 w-4" />
                        {t('common.edit')}
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Flag className="mr-2 h-4 w-4" />
                  {t('common.report')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
