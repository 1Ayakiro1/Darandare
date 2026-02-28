/**
 * Sheet with blog info: name, description, subscriber count. Owner can open Manage from here.
 * Uses BlogInfoContent for the body (same content as right panel in AppShell).
 */
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { BlogInfoContent } from './BlogInfoContent'
import type { Blog } from '@/types/blog'

interface BlogInfoSheetProps {
  blog: Blog | null
  /** Realm slug for correct blog/hub links. */
  realmSlug?: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  isOwner: boolean
  onOpenManage?: () => void
  isSubscribed?: boolean
  onSubscribe?: () => void
  onUnsubscribe?: () => void
  onReport?: () => void
}

export function BlogInfoSheet({
  blog,
  realmSlug,
  open,
  onOpenChange,
  isOwner,
  onOpenManage,
  isSubscribed,
  onSubscribe,
  onUnsubscribe,
  onReport,
}: BlogInfoSheetProps) {
  if (!blog) return null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="sr-only">{blog.name}</SheetTitle>
        </SheetHeader>
        <div className="space-y-3 p-3 pt-4">
          <BlogInfoContent
            blog={blog}
            realmSlug={realmSlug}
            isOwner={isOwner}
            onOpenManage={onOpenManage}
            onOpenManageFromPanel={() => onOpenChange(false)}
            isSubscribed={isSubscribed}
            onSubscribe={onSubscribe}
            onUnsubscribe={onUnsubscribe}
            onReport={onReport}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
