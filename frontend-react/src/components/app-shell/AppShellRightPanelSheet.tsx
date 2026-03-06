/**
 * Mobile Sheet for right panel content. Renders rightPanelContent from context.
 * Used when TABLET_BREAKPOINT matches (mobile); desktop/medium use AppShellRightPanel (column/overlay).
 */
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useAppShell } from './AppShellContext'
import { useTranslation } from '@/hooks/useTranslation'

interface AppShellRightPanelSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AppShellRightPanelSheet({ open, onOpenChange }: AppShellRightPanelSheetProps) {
  const { t } = useTranslation()
  const { rightPanelContent } = useAppShell()

  if (!rightPanelContent) return null

  const handleCloseAutoFocus = (_e: Event) => {
    const target = document.activeElement as HTMLElement | null
    if (target?.closest('[role="dialog"]')) {
      target.blur()
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col w-full sm:max-w-md p-0 gap-0"
        aria-describedby={undefined}
        onEscapeKeyDown={() => onOpenChange(false)}
        onCloseAutoFocus={handleCloseAutoFocus}
      >
        {/* A11y: provide an offscreen title so Radix DialogContent has a DialogTitle ancestor */}
        <SheetTitle className="sr-only">
          {t('appShell.rightPanel.detailsTitle') || t('appShell.rightPanel.details') || 'Подробнее'}
        </SheetTitle>
        <div className="flex flex-1 min-h-0 flex-col overflow-auto p-4 pt-14" role="complementary" aria-label={t('appShell.rightPanel.details')}>
          {rightPanelContent}
        </div>
      </SheetContent>
    </Sheet>
  )
}
