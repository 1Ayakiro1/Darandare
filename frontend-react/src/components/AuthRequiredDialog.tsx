import { useNavigate, useLocation } from 'react-router'
import { SignIn, X } from '@phosphor-icons/react'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { Button } from '@/components/ui/button'
import { useTranslation } from '@/hooks/useTranslation'

interface AuthRequiredDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
}

export function AuthRequiredDialog({
  open,
  onOpenChange,
  title,
}: AuthRequiredDialogProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()

  const handleAuth = () => {
    const currentPath = location.pathname + location.search
    const redirectUrl =
      currentPath !== '/auth' && currentPath !== '/auth?'
        ? `/auth?redirect=${encodeURIComponent(currentPath)}`
        : '/auth'
    navigate(redirectUrl)
    onOpenChange(false)
  }

  const dialogTitle = title || (t('authRequired.title') || 'Требуется авторизация')
  const actionText = t('authRequired.action') || 'Авторизоваться'

  const content = (
    <div className="flex flex-col h-full overflow-hidden flex-1 min-h-0">
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2
          className="text-lg font-semibold truncate min-w-0 pr-2"
          id="auth-required-title"
        >
          {dialogTitle}
        </h2>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
          aria-label={t('common.close')}
        >
          <X size={16} />
        </button>
      </div>
      <div className="flex flex-row gap-2 px-6 py-4 border-t shrink-0 min-w-0 overflow-hidden w-full [&>button]:min-h-10 [&>button]:min-w-0 [&>button]:justify-center">
        <Button onClick={handleAuth} className="w-full min-w-0">
          <SignIn size={16} className="mr-2 shrink-0" aria-hidden />
          <span className="truncate min-w-0 max-w-full">{actionText}</span>
        </Button>
      </div>
    </div>
  )

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModal.Content
        className="max-w-[min(480px,calc(100vw-2rem))] w-[min(100%,calc(100vw-2rem))] p-0 gap-0 overflow-hidden flex flex-col max-h-[90vh] rounded-[var(--radius-md)] sm:rounded-[var(--radius-lg)]"
        aria-describedby="auth-required-desc"
        aria-labelledby="auth-required-title"
        hideCloseButton
      >
        <ResponsiveModal.Description
          id="auth-required-desc"
          className="sr-only"
        >
          {t('authRequired.description')}
        </ResponsiveModal.Description>
        {content}
      </ResponsiveModal.Content>
    </ResponsiveModal>
  )
}
