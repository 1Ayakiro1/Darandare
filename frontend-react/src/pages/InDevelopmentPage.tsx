import { useTranslation } from '@/hooks/useTranslation'

export default function InDevelopmentPage() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[50vh] flex items-center justify-center px-4">
      <p className="text-lg text-muted-foreground">{t('common.inDevelopment') ?? 'В разработке'}</p>
    </div>
  )
}
