/**
 * Reusable meta field section for forms (CreateArticle, CreateDiscussion, etc.).
 * Provides consistent label, optional required indicator, and spacing.
 */
import { Label } from '@/components/ui/label'

export interface MetaSectionProps {
  /** Field label */
  label: string
  /** Show required asterisk when hasValue is false */
  required?: boolean
  /** When false and required, shows * */
  hasValue?: boolean
  /** Optional hint below label */
  hint?: React.ReactNode
  /** Input/textarea or other content */
  children: React.ReactNode
  /** htmlFor for label (accessibility) */
  htmlFor?: string
}

export function MetaSection({
  label,
  required,
  hasValue = true,
  hint,
  children,
  htmlFor,
}: MetaSectionProps) {
  return (
    <div className="space-y-1.5">
      <Label
        htmlFor={htmlFor}
        className="text-sm font-semibold"
      >
        {label}
        {required && !hasValue && <span className="text-destructive">*</span>}
      </Label>
      {hint && (
        <p className="text-[10px] sm:text-xs text-muted-foreground">{hint}</p>
      )}
      {children}
    </div>
  )
}
