import { useNavigate, useLocation } from 'react-router-dom'
import { LogIn, UserPlus, X, Lock } from 'lucide-react'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { Button } from '@/components/ui/button'
import { useTranslation } from '@/hooks/useTranslation'

interface AuthRequiredDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: string
}

export function AuthRequiredDialog({ 
  open, 
  onOpenChange,
  title,
  description 
}: AuthRequiredDialogProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()

  const handleSignIn = () => {
    const currentPath = location.pathname + location.search
    const redirectUrl = currentPath !== '/auth' && currentPath !== '/auth?' 
      ? `/auth?redirect=${encodeURIComponent(currentPath)}`
      : '/auth'
    navigate(redirectUrl)
    onOpenChange(false)
  }

  const handleSignUp = () => {
    const currentPath = location.pathname + location.search
    const redirectUrl = currentPath !== '/auth' && currentPath !== '/auth?' 
      ? `/auth?redirect=${encodeURIComponent(currentPath)}`
      : '/auth'
    navigate(redirectUrl)
    onOpenChange(false)
  }

  // Получаем переводы с проверкой
  const dialogTitle = title || (t('authRequired.title') || 'Требуется авторизация')
  const dialogDescription = description || (t('authRequired.description') || 'Для выполнения этого действия необходимо войти в аккаунт')
  const cancelText = t('common.cancel') || 'Отмена'
  const signInText = t('authRequired.signIn') || 'Войти'
  const signUpText = t('authRequired.signUp') || 'Зарегистрироваться'

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModal.Content className="w-[calc(100vw-2rem)] max-w-[425px] p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] gap-4">
        <ResponsiveModal.Header className="gap-3 text-center sm:text-left">
          <div className="mx-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0 sm:h-12 sm:w-12">
            <Lock className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
          </div>
          <ResponsiveModal.Title id="auth-required-title" className="text-lg font-semibold leading-tight sm:text-xl">
            {dialogTitle}
          </ResponsiveModal.Title>
          <ResponsiveModal.Description id="auth-required-desc" className="text-sm text-muted-foreground mt-0">
            {dialogDescription}
          </ResponsiveModal.Description>
        </ResponsiveModal.Header>
        <ResponsiveModal.Footer className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            <X className="mr-2 h-4 w-4 shrink-0" />
            {cancelText}
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-2">
            <Button
              variant="outline"
              onClick={handleSignIn}
              className="w-full sm:w-auto"
            >
              <LogIn className="mr-2 h-4 w-4 shrink-0" />
              {signInText}
            </Button>
            <Button
              onClick={handleSignUp}
              className="w-full sm:w-auto"
            >
              <UserPlus className="mr-2 h-4 w-4 shrink-0" />
              {signUpText}
            </Button>
          </div>
        </ResponsiveModal.Footer>
      </ResponsiveModal.Content>
    </ResponsiveModal>
  )
}
