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
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-sm z-[9999]"
        >
          <div className="bg-popover border border-border shadow-2xl rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex gap-3 items-start">
              <div className="mt-0.5 bg-primary/10 text-primary p-2 rounded-full shrink-0">
                <Cookie size={20} weight="duotone" />
              </div>
              <p className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                {t('cookieConsent.message') || 'Мы используем файлы cookie для обеспечения правильной работы сайта...'}
              </p>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleAccept} className="w-full sm:w-auto font-medium">
                {t('cookieConsent.accept') || 'Понятно'}
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
