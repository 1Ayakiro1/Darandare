/**
 * Phosphor icon mapping for discussion category groups (Общее, Разработка, Карьера, etc.).
 * Icons are shown only on group headers, not on individual channels.
 * Used in AppShellSecondPanel and DiscussionChannels.
 *
 * Bundle: only ~7 icons; loaded with the community app-shell chunk.
 */
import type { Icon } from '@phosphor-icons/react'
import {
  Hash,
  ChatsCircle,
  Code,
  Briefcase,
  Users,
  Question,
  BookOpen,
  Calendar,
} from '@phosphor-icons/react'

const groupNameToIcon: Record<string, Icon> = {
  General: ChatsCircle,
  Development: Code,
  Career: Briefcase,
  Community: Users,
  Support: Question,
  Learning: BookOpen,
  Projects: Users,
  Events: Calendar,
}

export function getGroupIcon(groupName: string): Icon {
  return groupNameToIcon[groupName] ?? Hash
}
