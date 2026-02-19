/**
 * Floating action button for creating content (article / post / discussion).
 * Shown on hub and list pages; opens menu or navigates to create.
 */
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PencilSimple, FileText, SquaresFour, ChatsTeardrop } from '@phosphor-icons/react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

const CREATE_PATHS = [
  { path: '/community/articles/create', labelKey: 'bottomBar.createArticle', icon: FileText },
  { path: '/community/posts', labelKey: 'bottomBar.createPost', icon: SquaresFour },
  { path: '/community/discussions/create', labelKey: 'bottomBar.createDiscussion', icon: ChatsTeardrop },
]

export function AppShellFAB() {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const pathname = location.pathname
  const isListOrHub =
    pathname === '/community' ||
    pathname === '/community/articles' ||
    pathname === '/community/posts' ||
    pathname === '/community/discussions'
  const isCreatePage =
    pathname.startsWith('/community/articles/create') ||
    pathname.startsWith('/community/discussions/create')

  if (!isListOrHub || isCreatePage) return null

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
          <PencilSimple className="h-[22px] w-[22px] shrink-0" weight="bold" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="min-w-[200px]">
        {CREATE_PATHS.map((item) => {
          const Icon = item.icon
          return (
            <DropdownMenuItem
              key={item.path}
              onClick={() => {
                setOpen(false)
                navigate(item.path)
              }}
              className="gap-3"
            >
              <Icon size={20} weight="regular" />
              {t(item.labelKey)}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
