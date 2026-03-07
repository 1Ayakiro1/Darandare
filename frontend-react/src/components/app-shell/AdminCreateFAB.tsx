/**
 * Floating action button for admin create actions (subscription, news, broadcast, task).
 * Same position and style as AppShellFAB (bottom-right, 56×56).
 */
import { useState } from 'react'
import { Plus } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export interface AdminCreateFABItem {
  labelKey: string
  icon?: React.ReactNode
  onClick: () => void
}

interface AdminCreateFABProps {
  items: AdminCreateFABItem[]
}

export function AdminCreateFAB({ items }: AdminCreateFABProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  if (items.length === 0) return null

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          className={cn(
            'fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] right-4 z-50',
            'h-14 w-14 shadow-lg border border-border/50',
            'rounded-[var(--radius-lg)]',
            'lg:bottom-6 lg:right-6',
            'active:scale-[0.96] active:opacity-90'
          )}
          aria-label={t('common.create')}
        >
          <Plus className="h-6 w-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="min-w-[200px]">
        {items.map((item) => (
          <DropdownMenuItem
            key={item.labelKey}
            onClick={() => {
              setOpen(false)
              item.onClick()
            }}
            className="gap-3"
          >
            {item.icon}
            {t(item.labelKey)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
