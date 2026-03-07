/**
 * Displays "Всего: N" in AppShell TopBar (via rightActions). Minimal text style to match header.
 */
import { useTranslation } from '@/hooks/useTranslation'

export interface AdminHeaderTotalProps {
  total: number
  /** Optional label key; default admin.common.total */
  labelKey?: string
  /** If set, render t(labelKey, { count: total }) instead of "Label: total" (e.g. "N всего") */
  useCountInterpolation?: boolean
}

export function AdminHeaderTotal({
  total,
  labelKey = 'admin.common.total',
  useCountInterpolation,
}: AdminHeaderTotalProps) {
  const { t } = useTranslation()
  const text = useCountInterpolation
    ? t(labelKey, { count: String(total) })
    : `${t(labelKey)}: ${total}`
  return (
    <span
      className="shrink-0 text-sm text-muted-foreground tabular-nums"
      aria-live="polite"
    >
      {text}
    </span>
  )
}
