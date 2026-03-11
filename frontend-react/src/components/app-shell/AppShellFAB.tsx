/**
 * Floating action button for creating content (article / post / discussion).
 * Shown on hub and list pages; opens menu or navigates to create.
 */
import { memo, useState } from 'react'
import { useNavigate } from 'react-router'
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
import { useCommunityBasePath } from '@/hooks/useRealm'
import type { ShellRouteProps } from './shellRouteProps'

const CREATE_PATHS = [
  { path: '/community/articles/create', labelKey: 'bottomBar.createArticle', icon: FileText },
  { path: '/community/posts/create', labelKey: 'bottomBar.createPost', icon: SquaresFour },
  { path: '/community/discussions/create', labelKey: 'bottomBar.createDiscussion', icon: ChatsTeardrop },
]

function AppShellFABInner({
  pathnameNormalized,
}: Pick<ShellRouteProps, 'pathnameNormalized'>) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const [open, setOpen] = useState(false)

  const isListOrHub =
    pathnameNormalized === '/community' ||
    pathnameNormalized === '/community/' ||
    pathnameNormalized === '/community/articles' ||
    pathnameNormalized === '/community/posts' ||
    pathnameNormalized === '/community/discussions'
  const isCreatePage =
    pathnameNormalized.startsWith('/community/articles/create') ||
    pathnameNormalized.startsWith('/community/posts/create') ||
    pathnameNormalized.startsWith('/community/discussions/create')

  const toFullPath = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p

  if (!isListOrHub || isCreatePage) return null

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          className={cn(
            'hidden lg:inline-flex',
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
                navigate(toFullPath(item.path))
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

export const AppShellFAB = memo(AppShellFABInner)
