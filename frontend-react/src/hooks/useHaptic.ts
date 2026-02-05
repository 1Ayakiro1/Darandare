/**
 * Haptic feedback via Vibration API.
 * Respects prefers-reduced-motion.
 */
export function useHaptic() {
  const trigger = (pattern: number | number[] = 10) => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!navigator.vibrate) return
    try {
      navigator.vibrate(pattern)
    } catch {
      // Ignore
    }
  }
  return { trigger }
}
