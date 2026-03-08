/**
 * Phosphor icon mapping for discussion category groups (Общее, Разработка, Форматы, etc.).
 * Lookup by slug (normalized from API group_name) so all groups get an icon; no fallback to Hash.
 * Used in AppShellSecondPanel and DiscussionChannels.
 */
import type { Icon } from '@phosphor-icons/react'
import {
  ChatsCircle,
  Code,
  Briefcase,
  Users,
  Question,
  BookOpen,
  Calendar,
  Folder,
  Tag,
  Flask,
  Planet,
  GraduationCap,
  Heart,
  CurrencyCircleDollar,
  House,
  Airplane,
  FirstAid,
  MapPin,
  GameController,
  PaintBrush,
} from '@phosphor-icons/react'
import { discussionCategoryGroupNameToSlug } from '@/lib/discussion-i18n'

/** Slug (from discussionCategoryGroupNameToSlug) -> Icon. Covers all forumCategoryGroupLabels. */
const slugToIcon: Record<string, Icon> = {
  general: ChatsCircle,
  development: Code,
  career: Briefcase,
  community: Users,
  support: Question,
  learning: BookOpen,
  projects: Users,
  events: Calendar,
  formats: Tag,
  'quality-testing': Flask,
  'physics-math': GraduationCap,
  'life-sciences': Heart,
  'chemistry-materials': Flask,
  'earth-space': Planet,
  'research-career': GraduationCap,
  interdisciplinary: BookOpen,
  'health-wellness': FirstAid,
  'money-finance': CurrencyCircleDollar,
  'family-home': House,
  'travel-leisure': Airplane,
  'food-lifestyle': Heart,
  'health-body': FirstAid,
  'money-work': Briefcase,
  'travel-relocation': MapPin,
  'media-games-fandom': GameController,
  'hobbies-creativity': PaintBrush,
  'support-advice': Question,
  'events-meetups': Calendar,
}

export function getGroupIcon(groupName: string): Icon {
  const slug = discussionCategoryGroupNameToSlug(groupName)
  return slugToIcon[slug] ?? Folder
}
