import { useState, useEffect } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { X, MagnifyingGlass, UserPlus, UserMinus, Shield, Prohibit } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getBlogUsers, banUserInBlog, addBlogEditor, removeBlogEditor } from '@/api/blogs'
import { searchProfilesByTag } from '@/api/search'
import { logger } from '@/lib/logger'
import type { Blog } from '@/types/blog'

interface BlogUser {
  id: string
  username: string
  avatar_url?: string | null
  role?: string
}

interface BlogUserManageSheetProps {
  blog: Blog
  open: boolean
  onOpenChange: (open: boolean) => void
  isOwner: boolean
  isAdmin: boolean
}

export function BlogUserManageSheet({ 
  blog, 
  open, 
  onOpenChange, 
  isOwner, 
  isAdmin 
}: BlogUserManageSheetProps) {
  const { t } = useTranslation()
  const [users, setUsers] = useState<BlogUser[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<BlogUser[]>([])
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Load blog users
  useEffect(() => {
    if (open && blog?.id) {
      loadUsers()
    }
  }, [open, blog?.id])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const blogUsers = await getBlogUsers(blog.id)
      setUsers(blogUsers)
    } catch (error) {
      logger.error('[BlogUserManageSheet] Failed to load users:', error)
    } finally {
      setLoading(false)
    }
  }

  // Search users
  useEffect(() => {
    if (searchQuery.trim()) {
      searchUsers()
    } else {
      setSearchResults([])
    }
  }, [searchQuery])

  const searchUsers = async () => {
    try {
      const results = await searchProfilesByTag(searchQuery.trim())
      const filteredResults = results
        .filter((profile: any) => !users.some(user => user.id === profile.id))
        .map((profile: any) => ({
          id: profile.id,
          username: profile.username,
          avatar_url: profile.avatar_url,
          role: undefined
        }))
      setSearchResults(filteredResults.slice(0, 10)) // Limit to 10 results
    } catch (error) {
      logger.error('[BlogUserManageSheet] Failed to search users:', error)
    }
  }

  const handleAddUser = async (user: BlogUser) => {
    setActionLoading(user.id)
    try {
      await addBlogEditor(blog.id, user.id)
      await loadUsers() // Reload users list
      setSearchQuery('') // Clear search
      setSearchResults([])
    } catch (error) {
      logger.error('[BlogUserManageSheet] Failed to add user:', error)
    } finally {
      setActionLoading(null)
    }
  }

  const handleRemoveUser = async (user: BlogUser) => {
    setActionLoading(user.id)
    try {
      await removeBlogEditor(blog.id, user.id)
      await loadUsers() // Reload users list
    } catch (error) {
      logger.error('[BlogUserManageSheet] Failed to remove user:', error)
    } finally {
      setActionLoading(null)
    }
  }

  const handleBanUser = async (user: BlogUser) => {
    setActionLoading(user.id)
    try {
      await banUserInBlog(blog.id, user.id, 'Banned by admin')
      await loadUsers() // Reload users list
    } catch (error) {
      logger.error('[BlogUserManageSheet] Failed to ban user:', error)
    } finally {
      setActionLoading(null)
    }
  }

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'owner': return 'bg-red-500'
      case 'admin': return 'bg-yellow-500'
      case 'editor': return 'bg-blue-500'
      case 'member': return 'bg-gray-500'
      default: return 'bg-gray-400'
    }
  }

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case 'owner': return t('blog.owner') || 'Владелец'
      case 'admin': return t('blog.administrator') || 'Администратор'
      case 'editor': return t('blog.editor') || 'Редактор'
      case 'member': return t('blog.member') || 'Участник'
      default: return t('blog.user') || 'Пользователь'
    }
  }

  const canManageUsers = isOwner || isAdmin

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-hidden">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Shield size={20} />
            {t('blog.manageUsers') || 'Управление пользователями'}
          </SheetTitle>
          <SheetDescription>
            {t('blog.manageUsersDescription') || 'Управляйте участниками блога, их ролями и доступом'}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col h-full mt-4">
          {/* Search */}
          {canManageUsers && (
            <div className="relative mb-4">
              <MagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder={t('blog.searchUsers') || 'Поиск пользователей...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          )}

          {/* Search Results */}
          {searchResults.length > 0 && canManageUsers && (
            <div className="mb-4">
              <h4 className="text-sm font-medium mb-2">{t('blog.searchResults') || 'Результаты поиска'}</h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {searchResults.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-2 rounded-lg border">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatar_url || undefined} />
                        <AvatarFallback>{user.username[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">@{user.username}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleAddUser(user)}
                      disabled={actionLoading === user.id}
                    >
                      <UserPlus size={14} className="mr-1" />
                      {t('blog.add') || 'Добавить'}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Users List */}
          <ScrollArea className="flex-1">
            <div className="space-y-2">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  {t('common.loading') || 'Загрузка...'}
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {t('blog.noUsers') || 'Нет пользователей'}
                </div>
              ) : (
                users.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user.avatar_url || undefined} />
                        <AvatarFallback>{user.username[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">@{user.username}</div>
                        <Badge variant="secondary" className={`text-xs ${getRoleColor(user.role)}`}>
                          {getRoleLabel(user.role)}
                        </Badge>
                      </div>
                    </div>
                    
                    {canManageUsers && user.role !== 'owner' && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" disabled={actionLoading === user.id}>
                            <X size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {user.role === 'admin' || user.role === 'editor' ? (
                            <DropdownMenuItem onClick={() => handleRemoveUser(user)}>
                              <UserMinus size={16} className="mr-2" />
                              {t('blog.removeFromAdmins') || 'Удалить из администраторов'}
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => handleAddUser(user)}>
                              <UserPlus size={16} className="mr-2" />
                              {t('blog.makeAdmin') || 'Сделать администратором'}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => handleBanUser(user)}
                            className="text-red-600"
                          >
                            <Prohibit size={16} className="mr-2" />
                            {t('blog.banUser') || 'Забанить пользователя'}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  )
}
