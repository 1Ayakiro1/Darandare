import { memo } from 'react'
import { User } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface ProfilePreviewCardProps {
  nickname: string
  bio?: string
  avatar?: string | null
  headline?: string
  location?: string
  email?: string
  website?: string
  t?: (key: string) => string
}

export const ProfilePreviewCard = memo(function ProfilePreviewCard({
  nickname,
  bio,
  avatar,
  headline,
  location,
  email,
  website,
  t = (key) => key,
}: ProfilePreviewCardProps) {
  const getAvatarColor = (nickname: string) => {
    const colors = [
      'bg-blue-500',
      'bg-emerald-500',
      'bg-purple-500',
      'bg-rose-500',
      'bg-indigo-500',
      'bg-destructive',
      'bg-amber-500',
      'bg-teal-500',
      'bg-orange-500',
      'bg-cyan-500',
      'bg-violet-500',
      'bg-lime-500',
      'bg-pink-500',
      'bg-sky-500',
      'bg-fuchsia-500',
    ]

    if (!nickname || nickname.trim() === '') return colors[0]

    const trimmed = nickname.trim().toLowerCase()
    let hash = 0

    for (let i = 0; i < trimmed.length; i++) {
      const char = trimmed.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }

    hash += trimmed.length * 31
    const index = Math.abs(hash) % colors.length
    return colors[index]
  }

  const colorClass = avatar ? 'bg-muted/60' : getAvatarColor(nickname)

  return (
    <div className="relative w-12 h-12 overflow-hidden rounded-full shadow-sm shrink-0 border border-border/50">
      {avatar ? (
        <img src={avatar} alt={nickname} className="h-full w-full object-cover" />
      ) : (
        <div className={cn('flex h-full w-full items-center justify-center text-base font-semibold text-white', colorClass)}>
          {nickname.charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  )
})
