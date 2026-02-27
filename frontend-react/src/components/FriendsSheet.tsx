import { useState, useMemo } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useNavigate } from 'react-router'
import { useCommunityBasePath, useRealmSlugOrDefault } from '@/hooks/useRealm'
import { getProfilePath } from '@/lib/realms'
import {
  Sheet,
  SheetContent,
  SheetClose,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Users,
  Search,
  UserPlus,
  MoreVertical,
  MessageCircle,
  Eye,
  Settings,
  CheckCircle2,
  Clock,
  ArrowRight,
  Heart,
  Activity,
  X,
} from 'lucide-react'
import type { Friendship, FriendRequest } from '@/types/friends'
import {
  mockFriendships,
  mockReceivedRequests,
  mockFriendStats,
} from '@/data/friendsMockData'
import { useTranslation } from '@/hooks/useTranslation'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface FriendsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function FriendsSheet({ open, onOpenChange }: FriendsSheetProps) {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const realmSlug = useRealmSlugOrDefault()
  const [searchQuery, setSearchQuery] = useState('')
  const { t } = useTranslation()
  const isMobile = useMediaQuery('(max-width: 767px)')

  const filteredFriends = useMemo(() => {
    return mockFriendships.filter((friendship) => {
      const friend = friendship.friend
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        return (
          friend.username.toLowerCase().includes(q) ||
          friend.displayName?.toLowerCase().includes(q) ||
          friend.bio?.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [searchQuery])

  const stats = mockFriendStats

  const navClass =
    'flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={isMobile ? 'bottom' : 'right'} hideCloseButton className="flex flex-col p-0">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b p-4">
          <SheetTitle className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('friends.sheet.title')}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {t('friends.sheet.description')}
          </SheetDescription>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
              <X className="h-4 w-4" />
            </Button>
          </SheetClose>
        </header>

        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="border-b border-border/50 px-4 py-3 sm:px-6">
            <p className="text-xs text-muted-foreground">{t('friends.sheet.description')}</p>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                {stats.totalFriends}
              </span>
              <span className="text-muted-foreground/50">·</span>
              <span className="flex items-center gap-1.5 text-green-600 dark:text-green-500">
                <Activity className="h-3.5 w-3.5" />
                {stats.onlineFriends} {t('friends.stats.online')}
              </span>
            </div>
          </div>

          <div className="border-b border-border/50 px-4 py-3 sm:px-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t('friends.search.placeholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 pl-10"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            {mockReceivedRequests.length > 0 && (
              <section className="mb-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    {t('friends.sheet.incomingRequests')}
                  </p>
                  <Badge variant="secondary" className="text-xs">
                    {mockReceivedRequests.length}
                  </Badge>
                </div>
                <div className="max-h-[180px] space-y-2 overflow-y-auto pr-1">
                  {mockReceivedRequests.slice(0, 5).map((request) => (
                    <ReceivedRequestItem key={request.id} request={request} t={t} />
                  ))}
                  {mockReceivedRequests.length > 5 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => {
                        onOpenChange(false)
                        navigate('/friends?tab=requests')
                      }}
                    >
                      {t('friends.sheet.showAll')} ({mockReceivedRequests.length})
                    </Button>
                  )}
                </div>
                <div className="my-4 h-px bg-border/40" />
              </section>
            )}

            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  {t('friends.sheet.myFriends')}
                </p>
                <Badge variant="secondary" className="text-xs">
                  {filteredFriends.length}
                </Badge>
              </div>
              {filteredFriends.length > 0 ? (
                <div className="max-h-[320px] space-y-1 overflow-y-auto pr-1">
                  {filteredFriends.map((friendship) => (
                    <FriendItem
                      key={friendship.id}
                      friendship={friendship}
                      t={t}
                      onMessage={() => {
                        onOpenChange(false)
                        navigate(`/messages/${friendship.friend.id}`)
                      }}
                      onViewProfile={() => {
                        onOpenChange(false)
                        navigate(getProfilePath(realmSlug, String(friendship.friend.uuid || friendship.friend.id)))
                      }}
                    />
                  ))}
                  {filteredFriends.length > 10 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2 w-full text-xs"
                      onClick={() => {
                        onOpenChange(false)
                        navigate('/friends')
                      }}
                    >
                      {t('friends.sheet.showAll')} ({filteredFriends.length})
                    </Button>
                  )}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {searchQuery ? t('friends.sheet.noFriendsSearch') : t('friends.sheet.noFriends')}
                </p>
              )}
            </section>
          </div>

          <div className="shrink-0 space-y-2 border-t border-border/50 bg-surface-subtle px-4 py-4 sm:px-6">
            <SheetClose asChild>
              <Button
                variant="outline"
                className="w-full gap-2 border-border/50"
                onClick={() => {
                  onOpenChange(false)
                  navigate('/friends')
                }}
              >
                <ArrowRight className="h-4 w-4" />
                {t('friends.sheet.openFullPage')}
              </Button>
            </SheetClose>
            <SheetClose asChild>
              <Button
                variant="ghost"
                className={cn(navClass, 'w-full justify-start')}
                onClick={() => {
                  onOpenChange(false)
                  toast.info(t('common.inDevelopment'))
                }}
              >
                <UserPlus className="h-4 w-4 shrink-0 text-muted-foreground" />
                {t('friends.hero.cta')}
              </Button>
            </SheetClose>
            <SheetClose asChild>
              <Button
                variant="ghost"
                className={cn(navClass, 'w-full justify-start')}
                onClick={() => {
                  onOpenChange(false)
                  navigate(`${communityBase}/settings/friends`)
                }}
              >
                <Settings className="h-4 w-4 shrink-0 text-muted-foreground" />
                {t('friends.sheet.friendsSettings')}
              </Button>
            </SheetClose>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function FriendItem({
  friendship,
  t,
  onViewProfile,
  onMessage,
}: {
  friendship: Friendship
  t: (k: string) => string
  onMessage: () => void
  onViewProfile: () => void
}) {
  const friend = friendship.friend

  return (
    <div className="group flex min-h-[52px] items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-hover">
      <div className="relative shrink-0">
        <Avatar className="h-10 w-10">
          <AvatarFallback className="text-sm">{friend.username[0].toUpperCase()}</AvatarFallback>
        </Avatar>
        {friend.isOnline && (
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-green-500" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium">{friend.displayName || friend.username}</span>
          {friend.verified && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />}
          {friendship.isFavorite && <Heart className="h-3.5 w-3.5 shrink-0 fill-red-500 text-red-500" />}
        </div>
        <p className="truncate text-xs text-muted-foreground">@{friend.username}</p>
      </div>
      <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onViewProfile} aria-label={t('friends.sheet.profile')}>
          <Eye className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onMessage} aria-label={t('friends.sheet.message')}>
          <MessageCircle className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

function ReceivedRequestItem({ request, t }: { request: FriendRequest; t: (k: string) => string }) {
  const sender = request.sender

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/50 bg-surface-subtle p-3">
      <Avatar className="h-10 w-10 shrink-0">
        <AvatarFallback className="text-sm">{sender.username[0].toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{sender.displayName || sender.username}</p>
        <p className="truncate text-xs text-muted-foreground">@{sender.username}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button size="sm" variant="default" className="h-8 w-8 p-0">
          <CheckCircle2 className="h-4 w-4" />
        </Button>
        <Button size="sm" variant="outline" className="h-8 w-8 p-0">
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
