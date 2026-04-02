import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Cookie } from '@phosphor-icons/react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/utils'

/** Viewport where bottom bar is visible (lg:hidden in BottomBar). */
const BOTTOM_BAR_MEDIA = '(max-width: 1023px)'

export function CookieConsent() {
  const { t } = useTranslation()
  const [show, setShow] = useState(false)
  const isMobileLayout = useMediaQuery(BOTTOM_BAR_MEDIA)

  useEffect(() => {
    const consent = localStorage.getItem('aetheris-cookie-consent')
    if (!consent) {
      const timer = setTimeout(() => setShow(true), 1500)
      return () => clearTimeout(timer)
    }
  }, [])

  const handleAccept = () => {
    localStorage.setItem('aetheris-cookie-consent', 'true')
    setShow(false)
  }

  // Parse message to make "Подробнее" or "Learn more" clickable
  const message = t('cookieConsent.message') || 'Мы используем файлы cookie для обеспечения правильной работы сайта. <Подробнее>'
  const moreText = message.includes('<Подробнее>') ? 'Подробнее' : 'Learn more'
  const parts = message.split(`<${moreText}>`)
  
  const handleMoreInfo = (e: React.MouseEvent) => {
    e.preventDefault()
    window.open('/legal/privacy', '_blank')
  }

  // Use a portal or fixed positioning. Fixed positioning with high z-index is fine here.
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className={cn(
            'fixed z-[9999]',
            isMobileLayout 
              ? 'bottom-4 left-4 right-4' 
              : 'bottom-6 left-1/2 -translate-x-1/2 w-[calc(100vw-2rem)] max-w-lg'
          )}
        >
          <div className="bg-background border border-border shadow-lg rounded-[var(--radius-lg)] p-4 gap-3">
            <div className="flex gap-3 items-start">
              <div className="text-primary shrink-0">
                <Cookie size={20} weight="duotone" />
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed flex-1">
                {parts[0]}
                {parts.length > 1 && (
                  <button
                    onClick={handleMoreInfo}
                    className="text-primary hover:underline underline-offset-4 transition-colors"
                    type="button"
                  >
                    {moreText}
                  </button>
                )}
              </p>
            </div>
            <div className="flex justify-end mt-3">
              <Button onClick={handleAccept} className="w-full font-medium">
                {t('cookieConsent.accept') || 'Понятно'}
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
