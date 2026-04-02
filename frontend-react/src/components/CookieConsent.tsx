import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Cookie } from '@phosphor-icons/react'

export function CookieConsent() {
  const { t } = useTranslation()
  const [show, setShow] = useState(false)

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

  // Use a portal or fixed positioning. Fixed positioning with high z-index is fine here.
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed bottom-4 left-4 right-4 z-[9999] mx-auto max-w-lg"
        >
          <div className="bg-background border border-border shadow-lg rounded-[var(--radius-lg)] p-4 gap-3">
            <div className="flex gap-3 items-start">
              <div className="text-primary shrink-0">
                <Cookie size={20} weight="duotone" />
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed flex-1">
                {t('cookieConsent.message') || 'Мы используем файлы cookie для обеспечения правильной работы сайта...'}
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
