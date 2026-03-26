import { useState, useEffect } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { MagnifyingGlass, UserPlus, Users, Globe } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import { getBlogUsers, addBlogEditor } from '@/api/blogs'
import { searchProfilesByTag } from '@/api/search'
import { logger } from '@/lib/logger'
import type { Blog } from '@/types/blog'

interface BlogUser {
  id: string
  username: string
  avatar_url?: string | null
  role?: string
}

interface BlogUserSearchProps {
  blog: Blog
  onUserAdded?: () => void
  isOwner: boolean
  isAdmin: boolean
}

export function BlogUserSearch({ blog, onUserAdded, isOwner, isAdmin }: BlogUserSearchProps) {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [localUsers, setLocalUsers] = useState<BlogUser[]>([])
  const [globalResults, setGlobalResults] = useState<BlogUser[]>([])
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'local' | 'global'>('local')

  const canSearch = isOwner || isAdmin

  // Load local users
  useEffect(() => {
    if (blog?.id) {
      loadLocalUsers()
    }
  }, [blog?.id])

  // Search users
  useEffect(() => {
    if (searchQuery.trim()) {
      searchUsers()
    } else {
      setGlobalResults([])
    }
  }, [searchQuery])

  const loadLocalUsers = async () => {
    setLoading(true)
    try {
      const users = await getBlogUsers(blog.id)
      setLocalUsers(users)
    } catch (error) {
      logger.error('[BlogUserSearch] Failed to load users:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchUsers = async () => {
    if (activeTab === 'global') {
      try {
        const results = await searchProfilesByTag(searchQuery.trim())
        const filteredResults = results
          .filter((profile: any) => !localUsers.some(user => user.id === profile.id))
          .map((profile: any) => ({
            id: profile.id,
            username: profile.username,
            avatar_url: profile.avatar_url,
            role: undefined
          }))
        setGlobalResults(filteredResults.slice(0, 10))
      } catch (error) {
        logger.error('[BlogUserSearch] Failed to search users:', error)
      }
    }
  }

  const handleAddUser = async (user: BlogUser) => {
    setActionLoading(user.id)
    try {
      await addBlogEditor(blog.id, user.id)
      await loadLocalUsers()
      setSearchQuery('')
      setGlobalResults([])
      onUserAdded?.()
    } catch (error) {
      logger.error('[BlogUserSearch] Failed to add user:', error)
    } finally {
      setActionLoading(null)
    }
  }

  const filteredLocalUsers = localUsers.filter(user =>
    user.username.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'owner': return 'bg-red-500'
      case 'admin': return 'bg-yellow-500'
      case 'moderator': return 'bg-purple-500'
      case 'editor': return 'bg-blue-500'
      case 'member': return 'bg-gray-500'
      default: return 'bg-gray-400'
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

  if (!canSearch) return null

  return (
    <div className="space-y-4">
      {/* Search Input */}
      <div className="relative">
        <MagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
        <Input
          placeholder={
            activeTab === 'local' 
              ? t('blog.searchInBlog', { defaultValue: 'Поиск в блоге...' })
              : t('blog.searchGlobal', { defaultValue: 'Поиск всех пользователей...' })
          }
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'local' | 'global')}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="local" className="flex items-center gap-2">
            <Users size={14} />
            {t('blog.localUsers', { defaultValue: 'В блоге' })}
          </TabsTrigger>
          <TabsTrigger value="global" className="flex items-center gap-2">
            <Globe size={14} />
            {t('blog.allUsers', { defaultValue: 'Все пользователи' })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="local" className="mt-4">
          <ScrollArea className="h-64">
            <div className="space-y-2">
              {loading ? (
                <div className="text-center py-4 text-muted-foreground">
                  {t('common.loading', { defaultValue: 'Загрузка...' })}
                </div>
              ) : filteredLocalUsers.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  {searchQuery ? t('blog.noUsersFound', { defaultValue: 'Пользователи не найдены' }) : t('blog.noUsers', { defaultValue: 'Нет пользователей' })}
                </div>
              ) : (
                filteredLocalUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-2 rounded-lg border">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatar_url || undefined} />
                        <AvatarFallback>{user.username[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-medium">@{user.username}</div>
                        <Badge variant="secondary" className={`text-xs ${getRoleColor(user.role)}`}>
                          {getRoleLabel(user.role)}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="global" className="mt-4">
          <ScrollArea className="h-64">
            <div className="space-y-2">
              {globalResults.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  {searchQuery ? t('blog.noUsersFound', { defaultValue: 'Пользователи не найдены' }) : t('blog.startTyping', { defaultValue: 'Начните вводить для поиска...' })}
                </div>
              ) : (
                globalResults.map((user) => (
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
                      {t('blog.add', { defaultValue: 'Добавить' })}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  )
}
