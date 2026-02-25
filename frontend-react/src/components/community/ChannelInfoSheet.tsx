/**
 * Sheet with channel info: name, description, subscriber count. Owner can open Manage from here.
 * Uses ChannelInfoContent for the body (same content as right panel in AppShell).
 */
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ChannelInfoContent } from './ChannelInfoContent'
import type { Channel } from '@/types/channel'

interface ChannelInfoSheetProps {
  channel: Channel | null
  open: boolean
  onOpenChange: (open: boolean) => void
  isOwner: boolean
  onOpenManage?: () => void
  isSubscribed?: boolean
  onSubscribe?: () => void
  onUnsubscribe?: () => void
  onReport?: () => void
}

export function ChannelInfoSheet({
  channel,
  open,
  onOpenChange,
  isOwner,
  onOpenManage,
  isSubscribed,
  onSubscribe,
  onUnsubscribe,
  onReport,
}: ChannelInfoSheetProps) {
  if (!channel) return null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="sr-only">{channel.name}</SheetTitle>
        </SheetHeader>
        <div className="space-y-3 p-3 pt-4">
          <ChannelInfoContent
            channel={channel}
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
