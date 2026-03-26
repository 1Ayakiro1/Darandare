import { useState, useEffect } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { toast } from 'sonner'
import { MagnifyingGlass, UserPlus, UserMinus, Shield, Prohibit, Gear } from '@phosphor-icons/react'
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
import { getBlogUsers, banUserInBlog, addBlogEditor, removeBlogEditor, updateBlogUserRole } from '@/api/blogs'
import { searchProfilesByTag } from '@/api/search'
import { logger } from '@/lib/logger'
import { UserRoleManageSheet } from './UserRoleManageSheet'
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
  const [filteredUsers, setFilteredUsers] = useState<BlogUser[]>([])
  const [searchResults, setSearchResults] = useState<BlogUser[]>([])
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [selectedUser, setSelectedUser] = useState<BlogUser | null>(null)
  const [showRoleManage, setShowRoleManage] = useState(false)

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

  // Search users - filter local blog users and search globally
  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = users.filter(user => 
        user.username.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredUsers(filtered)
      searchGlobalUsers()
    } else {
      setFilteredUsers(users)
      setSearchResults([])
    }
  }, [searchQuery, users])

  const searchGlobalUsers = async () => {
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
      setFilteredUsers([])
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

  const handleManageRole = (user: BlogUser) => {
    setSelectedUser(user)
    setShowRoleManage(true)
  }

  const handleSaveRole = async (role: string, permissions: any) => {
    if (!selectedUser) return
    
    setActionLoading(selectedUser.id)
    try {
      await updateBlogUserRole(blog.id, selectedUser.id, role, permissions)
      await loadUsers()
      setShowRoleManage(false)
      setSelectedUser(null)
      toast.success(t('blog.roleUpdated') || 'Роль пользователя обновлена')
    } catch (error) {
      logger.error('[BlogUserManageSheet] Failed to save user role:', error)
      toast.error(t('blog.failedToUpdateRole') || 'Не удалось обновить роль')
    } finally {
      setActionLoading(null)
    }
  }

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'owner': return 'bg-red-500 hover:bg-red-600'
      case 'admin': return 'bg-yellow-500 hover:bg-yellow-600'
      case 'moderator': return 'bg-purple-500 hover:bg-purple-600'
      case 'editor': return 'bg-blue-500 hover:bg-blue-600'
      case 'member': return 'bg-gray-500 hover:bg-gray-600'
      default: return 'bg-gray-400 hover:bg-gray-500'
    }
  }

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case 'owner': return t('blog.owner', { defaultValue: 'Владелец' })
      case 'admin': return t('blog.administrator', { defaultValue: 'Администратор' })
      case 'moderator': return t('blog.moderator', { defaultValue: 'Модератор' })
      case 'editor': return t('blog.editor', { defaultValue: 'Редактор' })
      case 'member': return t('blog.member', { defaultValue: 'Участник' })
      default: return t('blog.user', { defaultValue: 'Пользователь' })
    }
  }

  const canManageUsers = isOwner || isAdmin

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-md overflow-hidden">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Shield size={20} />
              {t('blog.manageUsers', { defaultValue: 'Управление пользователями' })}
            </SheetTitle>
            <SheetDescription>
              {t('blog.manageUsersDescription', { defaultValue: 'Управляйте участниками блога, их ролями и доступом' })}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col h-full mt-4">
            {/* Search */}
            {canManageUsers && (
              <div className="relative mb-4">
                <MagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
                <Input
                  placeholder={t('blog.searchLocalUsers', { defaultValue: 'Поиск среди участников блога...' })}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            )}

            {/* Search Results */}
            {searchResults.length > 0 && canManageUsers && (
              <div className="mb-4">
                <h4 className="text-sm font-medium mb-2">{t('blog.searchResults', { defaultValue: 'Результаты поиска' })}</h4>
                <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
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
                        {t('common.add', { defaultValue: 'Добавить' })}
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
                  {t('common.loading', { defaultValue: 'Загрузка...' })}
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {searchQuery ? t('blog.noUsersFound', { defaultValue: 'Пользователи не найдены' }) : t('blog.noUsers', { defaultValue: 'Нет пользователей' })}
                </div>
              ) : (
                filteredUsers.map((user) => (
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
                              <Gear size={16} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleManageRole(user)}>
                              <Shield size={16} className="mr-2" />
                              {t('blog.manageRole', { defaultValue: 'Управлять ролью' })}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {user.role === 'member' ? (
                              <>
                                <DropdownMenuItem onClick={() => handleAddUser(user)}>
                                  <UserPlus size={16} className="mr-2" />
                                  {t('blog.makeModerator', { defaultValue: 'Назначить модератором' })}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleAddUser(user)}>
                                  <UserPlus size={16} className="mr-2" />
                                  {t('blog.makeEditor', { defaultValue: 'Назначить редактором' })}
                                </DropdownMenuItem>
                              </>
                            ) : (
                              <DropdownMenuItem onClick={() => handleRemoveUser(user)}>
                                <UserMinus size={16} className="mr-2" />
                                {t('blog.removeRole', { defaultValue: 'Снять роль' })}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              onClick={() => handleBanUser(user)}
                              className="text-red-600"
                            >
                              <Prohibit size={16} className="mr-2" />
                              {t('blog.banUser', { defaultValue: 'Забанить пользователя' })}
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

      {/* Role Management Sheet */}
      {selectedUser && (
        <UserRoleManageSheet
          user={selectedUser}
          open={showRoleManage}
          onOpenChange={setShowRoleManage}
          currentRole={selectedUser.role || 'member'}
          onSave={handleSaveRole}
          isOwner={isOwner}
          isAdmin={isAdmin}
        />
      )}
    </>
  )
}
